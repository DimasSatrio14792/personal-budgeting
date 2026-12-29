import { generateTrxCode } from '../db.js';
import { buildOccurredAt, toJakartaParts } from '../utils/datetime.js';

export const STOCK_CATALOG = {
  BBCA: { name: 'Bank Central Asia Tbk', sector: 'Keuangan', price: 10125 },
  BBRI: { name: 'Bank Rakyat Indonesia Tbk', sector: 'Keuangan', price: 5050 },
  BMRI: { name: 'Bank Mandiri (Persero) Tbk', sector: 'Keuangan', price: 6450 },
  BBNI: { name: 'Bank Negara Indonesia Tbk', sector: 'Keuangan', price: 5275 },
  TLKM: { name: 'Telkom Indonesia Tbk', sector: 'Infrastruktur', price: 3280 },
  ASII: { name: 'Astra International Tbk', sector: 'Otomotif & Industri', price: 5150 },
  GOTO: { name: 'GoTo Gojek Tokopedia Tbk', sector: 'Teknologi', price: 72 },
  UNVR: { name: 'Unilever Indonesia Tbk', sector: 'Konsumer', price: 2150 },
  ICBP: { name: 'Indofood CBP Sukses Makmur', sector: 'Konsumer', price: 11400 },
  ADRO: { name: 'Alamtri Resources Indonesia', sector: 'Energi', price: 2740 },
  ANTM: { name: 'Aneka Tambang Tbk', sector: 'Material Dasar', price: 1620 },
  BRIS: { name: 'Bank Syariah Indonesia Tbk', sector: 'Keuangan', price: 2940 },
  AMMN: { name: 'Amman Mineral Internasional', sector: 'Material Dasar', price: 8950 },
};

const INFLOW_TYPES = new Set(['income', 'stock_sell', 'stock_dividend']);
const OUTFLOW_TYPES = new Set(['expense', 'service_motor', 'service_mobil', 'stock_buy']);

function resolveTimestamp(payload) {
  if (payload.occurredAt) {
    const parsed = toJakartaParts(payload.occurredAt);
    return {
      iso: parsed.iso,
      date: payload.txDate || parsed.date,
      time: payload.txTime || parsed.time,
    };
  }
  return buildOccurredAt(payload.txDate, payload.txTime);
}

function getTrxPrefix(txType) {
  switch (txType) {
    case 'income':
      return 'INC';
    case 'service_motor':
    case 'service_mobil':
      return 'SRV';
    case 'stock_buy':
    case 'stock_sell':
      return 'STK';
    case 'stock_dividend':
      return 'DIV';
    case 'transfer':
      return 'TRF';
    default:
      return 'EXP';
  }
}

export function runInTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback failure if already closed
    }
    throw error;
  }
}

export function recordComplexTransaction(db, userId, payload) {
  return runInTransaction(db, () => {
    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      const err = new Error('Nominal transaksi harus lebih dari 0.');
      err.status = 400;
      throw err;
    }

    const feeAmount = Math.max(0, Number(payload.feeAmount || 0) || 0);
    const txType = payload.txType || 'expense';
    const wallet = db
      .prepare('SELECT * FROM wallets WHERE id = ? AND user_id = ?')
      .get(Number(payload.walletId), userId);

    if (!wallet) {
      const err = new Error('Dompet atau kartu sumber tidak ditemukan.');
      err.status = 404;
      throw err;
    }

    let targetWallet = null;
    if (txType === 'transfer') {
      targetWallet = db
        .prepare('SELECT * FROM wallets WHERE id = ? AND user_id = ?')
        .get(Number(payload.targetWalletId), userId);
      if (!targetWallet) {
        const err = new Error('Dompet tujuan transfer tidak ditemukan.');
        err.status = 400;
        throw err;
      }
      if (targetWallet.id === wallet.id) {
        const err = new Error('Dompet asal dan tujuan transfer tidak boleh sama.');
        err.status = 400;
        throw err;
      }
    }

    const stamp = resolveTimestamp(payload);
    const nowIso = toJakartaParts().iso;
    const trxCode = payload.trxCode || generateTrxCode(getTrxPrefix(txType));
    const metadata = payload.metadata && typeof payload.metadata === 'object' ? { ...payload.metadata } : {};

    const insertTx = db.prepare(`
      INSERT INTO transactions (
        user_id, trx_code, wallet_id, target_wallet_id, tx_type, category, sub_category,
        title, merchant_or_source, amount, fee_amount, occurred_at, tx_date, tx_time,
        recorded_via, ai_prompt, ai_confidence, notes, metadata_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const txRes = insertTx.run(
      userId,
      trxCode,
      wallet.id,
      targetWallet ? targetWallet.id : null,
      txType,
      payload.category || defaultCategoryForType(txType),
      payload.subCategory || '',
      String(payload.title || 'Transaksi Keuangan').trim(),
      String(payload.merchantOrSource || '').trim(),
      amount,
      feeAmount,
      stamp.iso,
      stamp.date,
      stamp.time,
      payload.recordedVia || 'manual',
      payload.aiPrompt || '',
      Number(payload.aiConfidence ?? 1),
      String(payload.notes || '').trim(),
      JSON.stringify(metadata),
      nowIso
    );
    const txId = Number(txRes.lastInsertRowid);

    // Update wallet balances atomically
    if (INFLOW_TYPES.has(txType)) {
      db.prepare('UPDATE wallets SET balance = balance + ?, updated_at = ? WHERE id = ?').run(
        amount,
        nowIso,
        wallet.id
      );
    } else if (OUTFLOW_TYPES.has(txType)) {
      db.prepare('UPDATE wallets SET balance = balance - ?, updated_at = ? WHERE id = ?').run(
        amount,
        nowIso,
        wallet.id
      );
    } else if (txType === 'transfer' && targetWallet) {
      db.prepare('UPDATE wallets SET balance = balance - ?, updated_at = ? WHERE id = ?').run(
        amount + feeAmount,
        nowIso,
        wallet.id
      );
      db.prepare('UPDATE wallets SET balance = balance + ?, updated_at = ? WHERE id = ?').run(
        amount,
        nowIso,
        targetWallet.id
      );
    }

    // Linked Vehicle Service record
    let vehicleService = null;
    if (txType === 'service_motor' || txType === 'service_mobil') {
      const vehicleType = txType === 'service_motor' ? 'motor' : 'mobil';
      let vehicle = null;
      if (payload.vehicleId) {
        vehicle = db
          .prepare('SELECT * FROM vehicles WHERE id = ? AND user_id = ?')
          .get(Number(payload.vehicleId), userId);
      } else {
        vehicle = db
          .prepare('SELECT * FROM vehicles WHERE user_id = ? AND type = ? ORDER BY id ASC LIMIT 1')
          .get(userId, vehicleType);
      }

      const odometerKm = Number(metadata.odometerKm || payload.odometerKm || vehicle?.current_odometer || 0);
      const nextServiceKm = Number(
        metadata.nextServiceKm || payload.nextServiceKm || (odometerKm > 0 ? odometerKm + (vehicleType === 'motor' ? 2000 : 5000) : 0)
      );
      const partsCost = Number(metadata.partsCost ?? Math.round(amount * 0.7));
      const laborCost = Number(metadata.laborCost ?? Math.max(0, amount - partsCost));
      const items = Array.isArray(metadata.items) ? metadata.items : [];
      const vehicleLabel =
        vehicle ? `${vehicle.name}${vehicle.plate_number ? ` (${vehicle.plate_number})` : ''}` : metadata.vehicleName || (vehicleType === 'motor' ? 'Motor Pribadi' : 'Mobil Pribadi');

      const vsRes = db
        .prepare(`
          INSERT INTO vehicle_services (
            user_id, vehicle_id, transaction_id, wallet_id, vehicle_type, vehicle_label,
            service_type, workshop_name, odometer_km, next_service_km, next_service_date,
            parts_cost, labor_cost, total_cost, items_json, notes, serviced_at, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          userId,
          vehicle ? vehicle.id : null,
          txId,
          wallet.id,
          vehicleType,
          vehicleLabel,
          metadata.serviceType || payload.title || 'Servis Kendaraan',
          payload.merchantOrSource || metadata.workshop || 'Bengkel Umum',
          odometerKm,
          nextServiceKm,
          metadata.nextServiceDate || '',
          partsCost,
          laborCost,
          amount,
          JSON.stringify(items),
          payload.notes || '',
          stamp.iso,
          nowIso
        );

      if (vehicle && odometerKm > vehicle.current_odometer) {
        db.prepare(
          'UPDATE vehicles SET current_odometer = ?, next_service_odometer = ?, updated_at = ? WHERE id = ?'
        ).run(odometerKm, nextServiceKm || vehicle.next_service_odometer, nowIso, vehicle.id);
      }

      vehicleService = db
        .prepare('SELECT * FROM vehicle_services WHERE id = ?')
        .get(Number(vsRes.lastInsertRowid));
    }

    // Linked Stock transaction & holding upsert
    let stockRecord = null;
    if (txType === 'stock_buy' || txType === 'stock_sell' || txType === 'stock_dividend') {
      const ticker = String(metadata.ticker || payload.ticker || 'BBCA').toUpperCase().replace(/\.JK$/i, '');
      const catalogInfo = STOCK_CATALOG[ticker] || { name: `${ticker} Tbk`, sector: 'Saham', price: Number(metadata.pricePerShare || 1000) };
      let pricePerShare = Number(metadata.pricePerShare || catalogInfo.price || 1000);
      let lots = Number(metadata.lots || 0);
      let shares = Number(metadata.shares || (lots > 0 ? lots * 100 : 0));

      if (txType !== 'stock_dividend' && shares <= 0 && pricePerShare > 0) {
        const netBasis = Math.max(0, amount - feeAmount);
        shares = Math.max(1, Math.round(netBasis / pricePerShare));
        lots = Math.max(1, Math.round(shares / 100));
      } else if (txType !== 'stock_dividend' && lots <= 0 && shares > 0) {
        lots = Math.max(1, Math.round(shares / 100));
      }

      let holding = db
        .prepare('SELECT * FROM stock_holdings WHERE user_id = ? AND ticker = ?')
        .get(userId, ticker);

      if (!holding) {
        const hRes = db
          .prepare(`
            INSERT INTO stock_holdings (
              user_id, ticker, company_name, sector, market, lots, shares,
              avg_buy_price, current_price, total_invested, total_dividends, updated_at
            ) VALUES (?, ?, ?, ?, 'IDX', 0, 0, ?, ?, 0, 0, ?)
          `)
          .run(userId, ticker, metadata.companyName || catalogInfo.name, catalogInfo.sector, pricePerShare, pricePerShare, nowIso);
        holding = db.prepare('SELECT * FROM stock_holdings WHERE id = ?').get(Number(hRes.lastInsertRowid));
      }

      if (txType === 'stock_buy') {
        const newShares = holding.shares + shares;
        const newLots = holding.lots + lots;
        const newInvested = holding.total_invested + amount;
        const newAvg = newShares > 0 ? Math.round(newInvested / newShares) : pricePerShare;
        const latestPrice = Number(metadata.pricePerShare || holding.current_price || pricePerShare);

        db.prepare(`
          UPDATE stock_holdings
          SET lots = ?, shares = ?, avg_buy_price = ?, current_price = ?, total_invested = ?, updated_at = ?
          WHERE id = ?
        `).run(newLots, newShares, newAvg, latestPrice, newInvested, nowIso, holding.id);
      } else if (txType === 'stock_sell') {
        const soldShares = Math.min(holding.shares, shares);
        const remainingShares = Math.max(0, holding.shares - soldShares);
        const remainingLots = Math.max(0, Math.floor(remainingShares / 100));
        const costBasisRemoved = holding.shares > 0 ? (soldShares / holding.shares) * holding.total_invested : 0;
        const remainingInvested = Math.max(0, Math.round(holding.total_invested - costBasisRemoved));

        db.prepare(`
          UPDATE stock_holdings
          SET lots = ?, shares = ?, total_invested = ?, current_price = ?, updated_at = ?
          WHERE id = ?
        `).run(remainingLots, remainingShares, remainingInvested, pricePerShare || holding.current_price, nowIso, holding.id);
      } else if (txType === 'stock_dividend') {
        db.prepare('UPDATE stock_holdings SET total_dividends = total_dividends + ?, updated_at = ? WHERE id = ?').run(
          amount,
          nowIso,
          holding.id
        );
      }

      const action = txType === 'stock_buy' ? 'BUY' : txType === 'stock_sell' ? 'SELL' : 'DIVIDEND';
      const grossAmount = txType === 'stock_buy' ? Math.max(0, amount - feeAmount) : amount + feeAmount;
      const stRes = db
        .prepare(`
          INSERT INTO stock_transactions (
            user_id, holding_id, transaction_id, wallet_id, action, ticker,
            lots, shares, price_per_share, gross_amount, broker_fee, net_amount, executed_at, notes, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          userId,
          holding.id,
          txId,
          wallet.id,
          action,
          ticker,
          lots,
          shares,
          pricePerShare,
          grossAmount,
          feeAmount,
          amount,
          stamp.iso,
          payload.notes || '',
          nowIso
        );

      stockRecord = db.prepare('SELECT * FROM stock_transactions WHERE id = ?').get(Number(stRes.lastInsertRowid));
    }

    const createdTx = db
      .prepare(`
        SELECT t.*, w.name AS wallet_name, w.provider AS wallet_provider, w.code AS wallet_code,
               tw.name AS target_wallet_name, tw.provider AS target_wallet_provider
        FROM transactions t
        JOIN wallets w ON w.id = t.wallet_id
        LEFT JOIN wallets tw ON tw.id = t.target_wallet_id
        WHERE t.id = ?
      `)
      .get(txId);

    return {
      transaction: hydrateTransaction(createdTx),
      vehicleService,
      stockTransaction: stockRecord,
    };
  });
}

export function deleteComplexTransaction(db, userId, txId) {
  return runInTransaction(db, () => {
    const tx = db
      .prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
      .get(Number(txId), userId);

    if (!tx) {
      const err = new Error('Transaksi tidak ditemukan.');
      err.status = 404;
      throw err;
    }

    const nowIso = toJakartaParts().iso;

    // Reverse wallet balance impact
    if (INFLOW_TYPES.has(tx.tx_type)) {
      db.prepare('UPDATE wallets SET balance = balance - ?, updated_at = ? WHERE id = ?').run(
        tx.amount,
        nowIso,
        tx.wallet_id
      );
    } else if (OUTFLOW_TYPES.has(tx.tx_type)) {
      db.prepare('UPDATE wallets SET balance = balance + ?, updated_at = ? WHERE id = ?').run(
        tx.amount,
        nowIso,
        tx.wallet_id
      );
    } else if (tx.tx_type === 'transfer' && tx.target_wallet_id) {
      db.prepare('UPDATE wallets SET balance = balance + ?, updated_at = ? WHERE id = ?').run(
        tx.amount + (tx.fee_amount || 0),
        nowIso,
        tx.wallet_id
      );
      db.prepare('UPDATE wallets SET balance = balance - ?, updated_at = ? WHERE id = ?').run(
        tx.amount,
        nowIso,
        tx.target_wallet_id
      );
    }

    // Reverse stock holding impact if applicable
    const stockTx = db
      .prepare('SELECT * FROM stock_transactions WHERE transaction_id = ? AND user_id = ?')
      .get(tx.id, userId);

    if (stockTx && stockTx.holding_id) {
      const holding = db
        .prepare('SELECT * FROM stock_holdings WHERE id = ?')
        .get(stockTx.holding_id);
      if (holding) {
        if (stockTx.action === 'BUY') {
          const newShares = Math.max(0, holding.shares - stockTx.shares);
          const newLots = Math.max(0, holding.lots - stockTx.lots);
          const newInvested = Math.max(0, holding.total_invested - stockTx.net_amount);
          const newAvg = newShares > 0 ? Math.round(newInvested / newShares) : holding.avg_buy_price;
          db.prepare(
            'UPDATE stock_holdings SET lots = ?, shares = ?, total_invested = ?, avg_buy_price = ?, updated_at = ? WHERE id = ?'
          ).run(newLots, newShares, newInvested, newAvg, nowIso, holding.id);
        } else if (stockTx.action === 'SELL') {
          const newShares = holding.shares + stockTx.shares;
          const newLots = holding.lots + stockTx.lots;
          const restoredInvested = holding.total_invested + stockTx.shares * holding.avg_buy_price;
          db.prepare(
            'UPDATE stock_holdings SET lots = ?, shares = ?, total_invested = ?, updated_at = ? WHERE id = ?'
          ).run(newLots, newShares, Math.round(restoredInvested), nowIso, holding.id);
        } else if (stockTx.action === 'DIVIDEND') {
          db.prepare(
            'UPDATE stock_holdings SET total_dividends = MAX(0, total_dividends - ?), updated_at = ? WHERE id = ?'
          ).run(stockTx.net_amount, nowIso, holding.id);
        }
      }
    }

    db.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?').run(tx.id, userId);
    return { deletedId: tx.id };
  });
}

export function hydrateStockHolding(h) {
  const shares = Number(h.shares || 0);
  const currentPrice = Number(h.current_price || 0);
  const totalInvested = Number(h.total_invested || 0);
  const marketValue = shares * currentPrice;
  const unrealizedProfit = marketValue - totalInvested;
  const profitPercent = totalInvested > 0 ? (unrealizedProfit / totalInvested) * 100 : 0;
  return {
    id: h.id,
    ticker: h.ticker,
    companyName: h.company_name,
    sector: h.sector,
    market: h.market,
    lots: Number(h.lots || 0),
    shares,
    avgBuyPrice: Number(h.avg_buy_price || 0),
    currentPrice,
    totalInvested,
    totalDividends: Number(h.total_dividends || 0),
    marketValue,
    unrealizedProfit,
    profitPercent,
    updatedAt: h.updated_at,
  };
}

export function hydrateTransaction(row) {
  if (!row) return null;
  let metadata = {};
  try {
    metadata = JSON.parse(row.metadata_json || '{}');
  } catch {
    metadata = {};
  }
  return {
    id: row.id,
    trxCode: row.trx_code,
    walletId: row.wallet_id,
    walletName: row.wallet_name,
    walletProvider: row.wallet_provider,
    walletCode: row.wallet_code,
    targetWalletId: row.target_wallet_id,
    targetWalletName: row.target_wallet_name || null,
    targetWalletProvider: row.target_wallet_provider || null,
    txType: row.tx_type,
    category: row.category,
    subCategory: row.sub_category,
    title: row.title,
    merchantOrSource: row.merchant_or_source,
    amount: row.amount,
    feeAmount: row.fee_amount,
    occurredAt: row.occurred_at,
    txDate: row.tx_date,
    txTime: row.tx_time,
    recordedVia: row.recorded_via,
    aiPrompt: row.ai_prompt,
    aiConfidence: row.ai_confidence,
    notes: row.notes,
    metadata,
    createdAt: row.created_at,
  };
}

export function defaultCategoryForType(txType) {
  switch (txType) {
    case 'income':
      return 'Gaji & Pemasukan';
    case 'service_motor':
    case 'service_mobil':
      return 'Servis Kendaraan';
    case 'stock_buy':
    case 'stock_sell':
      return 'Nabung Saham';
    case 'stock_dividend':
      return 'Dividen Saham';
    case 'transfer':
      return 'Transfer Antar Kartu';
    default:
      return 'Pengeluaran Umum';
  }
}
