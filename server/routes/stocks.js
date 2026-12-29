import express from 'express';
import { hydrateStockHolding, recordComplexTransaction, STOCK_CATALOG } from '../services/ledger.js';
import { toJakartaParts } from '../utils/datetime.js';

export function createStocksRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const holdingsRaw = db
      .prepare('SELECT * FROM stock_holdings WHERE user_id = ? ORDER BY (shares * current_price) DESC')
      .all(req.user.id);

    const holdings = holdingsRaw.map(hydrateStockHolding);

    const transactions = db
      .prepare(`
        SELECT st.*, w.name AS wallet_name, w.provider AS wallet_provider, t.trx_code, t.tx_date, t.tx_time
        FROM stock_transactions st
        JOIN wallets w ON w.id = st.wallet_id
        LEFT JOIN transactions t ON t.id = st.transaction_id
        WHERE st.user_id = ?
        ORDER BY st.executed_at DESC, st.id DESC
      `)
      .all(req.user.id);

    const totalInvested = holdings.reduce((s, h) => s + h.totalInvested, 0);
    const totalMarketValue = holdings.reduce((s, h) => s + h.marketValue, 0);
    const totalDividends = holdings.reduce((s, h) => s + h.totalDividends, 0);

    res.json({
      holdings,
      transactions,
      catalog: STOCK_CATALOG,
      summary: {
        totalInvested,
        totalMarketValue,
        totalDividends,
        unrealizedProfit: totalMarketValue - totalInvested,
        profitPercent: totalInvested > 0 ? Number((((totalMarketValue - totalInvested) / totalInvested) * 100).toFixed(2)) : 0,
      },
    });
  });

  router.post('/trade', (req, res) => {
    try {
      const {
        action = 'BUY',
        ticker,
        lots = 0,
        pricePerShare,
        amount,
        brokerFee = 0,
        walletId,
        notes = '',
        txDate,
        txTime,
      } = req.body || {};

      const cleanTicker = String(ticker || 'BBCA').trim().toUpperCase();
      const info = STOCK_CATALOG[cleanTicker] || { name: `${cleanTicker} Tbk`, price: 1000 };
      const cleanPrice = Number(pricePerShare || info.price);
      const cleanLots = Number(lots || 0);
      const cleanShares = cleanLots > 0 ? cleanLots * 100 : 0;
      const computedGross = amount ? Number(amount) : cleanShares * cleanPrice;
      const fee = Number(brokerFee || 0);

      let txType = 'stock_buy';
      let finalAmount = computedGross + fee;
      let title = `Nabung Saham ${cleanTicker} (${cleanLots || Math.max(1, Math.round(computedGross / (cleanPrice * 100)))} Lot)`;

      if (action === 'SELL') {
        txType = 'stock_sell';
        finalAmount = Math.max(1, computedGross - fee);
        title = `Jual Saham ${cleanTicker} (${cleanLots} Lot)`;
      } else if (action === 'DIVIDEND') {
        txType = 'stock_dividend';
        finalAmount = Number(amount || computedGross);
        title = `Dividen Saham ${cleanTicker}`;
      }

      const result = recordComplexTransaction(db, req.user.id, {
        walletId,
        txType,
        category: txType === 'stock_dividend' ? 'Dividen Saham' : 'Nabung Saham',
        subCategory: cleanTicker,
        title,
        merchantOrSource: info.name,
        amount: finalAmount,
        feeAmount: fee,
        txDate,
        txTime,
        recordedVia: 'manual',
        notes,
        metadata: {
          ticker: cleanTicker,
          companyName: info.name,
          lots: cleanLots,
          shares: cleanShares,
          pricePerShare: cleanPrice,
        },
      });

      res.status(201).json(result);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  router.patch('/holdings/:id/price', (req, res) => {
    const holding = db
      .prepare('SELECT * FROM stock_holdings WHERE id = ? AND user_id = ?')
      .get(Number(req.params.id), req.user.id);
    if (!holding) {
      return res.status(404).json({ error: 'Kepemilikan saham tidak ditemukan.' });
    }
    const nextPrice = Number(req.body?.currentPrice);
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      return res.status(400).json({ error: 'Harga saham tidak valid.' });
    }
    const nowIso = toJakartaParts().iso;
    db.prepare('UPDATE stock_holdings SET current_price = ?, updated_at = ? WHERE id = ?').run(
      nextPrice,
      nowIso,
      holding.id
    );
    const updated = db.prepare('SELECT * FROM stock_holdings WHERE id = ?').get(holding.id);
    res.json({ holding: updated });
  });

  return router;
}
