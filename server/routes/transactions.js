import express from 'express';
import { deleteComplexTransaction, hydrateTransaction, recordComplexTransaction } from '../services/ledger.js';

export function createTransactionsRouter(db) {
  const router = express.Router();

  function buildFilterQuery(userId, query) {
    const clauses = ['t.user_id = ?'];
    const params = [userId];

    if (query.walletId) {
      clauses.push('(t.wallet_id = ? OR t.target_wallet_id = ?)');
      params.push(Number(query.walletId), Number(query.walletId));
    }
    if (query.txType && query.txType !== 'all') {
      clauses.push('t.tx_type = ?');
      params.push(String(query.txType));
    }
    if (query.category && query.category !== 'all') {
      clauses.push('t.category = ?');
      params.push(String(query.category));
    }
    if (query.recordedVia && query.recordedVia !== 'all') {
      clauses.push('t.recorded_via = ?');
      params.push(String(query.recordedVia));
    }
    if (query.dateFrom) {
      clauses.push('t.tx_date >= ?');
      params.push(String(query.dateFrom));
    }
    if (query.dateTo) {
      clauses.push('t.tx_date <= ?');
      params.push(String(query.dateTo));
    }
    if (query.search) {
      clauses.push('(t.title LIKE ? OR t.merchant_or_source LIKE ? OR t.category LIKE ? OR t.notes LIKE ? OR t.trx_code LIKE ?)');
      const term = `%${String(query.search).trim()}%`;
      params.push(term, term, term, term, term);
    }

    return { whereSql: clauses.join(' AND '), params };
  }

  router.get('/', (req, res) => {
    const { whereSql, params } = buildFilterQuery(req.user.id, req.query || {});
    const limit = Math.min(200, Math.max(1, Number(req.query?.limit || 80)));
    const offset = Math.max(0, Number(req.query?.offset || 0));

    const rows = db
      .prepare(`
        SELECT t.*, w.name AS wallet_name, w.provider AS wallet_provider, w.code AS wallet_code,
               tw.name AS target_wallet_name, tw.provider AS target_wallet_provider
        FROM transactions t
        JOIN wallets w ON w.id = t.wallet_id
        LEFT JOIN wallets tw ON tw.id = t.target_wallet_id
        WHERE ${whereSql}
        ORDER BY t.occurred_at DESC, t.id DESC
        LIMIT ? OFFSET ?
      `)
      .all(...params, limit, offset);

    const totals = db
      .prepare(`
        SELECT
          COUNT(*) AS count,
          SUM(CASE WHEN t.tx_type IN ('income', 'stock_sell', 'stock_dividend') THEN t.amount ELSE 0 END) AS total_inflow,
          SUM(CASE WHEN t.tx_type IN ('expense', 'service_motor', 'service_mobil', 'stock_buy') THEN t.amount ELSE 0 END) AS total_outflow
        FROM transactions t
        WHERE ${whereSql}
      `)
      .get(...params);

    res.json({
      transactions: rows.map(hydrateTransaction),
      totals: {
        count: Number(totals?.count || 0),
        totalInflow: Number(totals?.total_inflow || 0),
        totalOutflow: Number(totals?.total_outflow || 0),
      },
    });
  });

  router.post('/', (req, res) => {
    try {
      const result = recordComplexTransaction(db, req.user.id, req.body || {});
      res.status(201).json(result);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  router.patch('/:id', (req, res) => {
    const existing = db
      .prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
      .get(Number(req.params.id), req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    }
    const { title, category, merchantOrSource, notes, txDate, txTime } = req.body || {};
    const nextDate = txDate || existing.tx_date;
    const nextTime = txTime ? (txTime.length === 5 ? `${txTime}:00` : txTime) : existing.tx_time;
    const nextOccurred = `${nextDate}T${nextTime}+07:00`;

    db.prepare(`
      UPDATE transactions
      SET title = ?, category = ?, merchant_or_source = ?, notes = ?,
          tx_date = ?, tx_time = ?, occurred_at = ?
      WHERE id = ? AND user_id = ?
    `).run(
      title !== undefined ? String(title).trim() : existing.title,
      category !== undefined ? String(category).trim() : existing.category,
      merchantOrSource !== undefined ? String(merchantOrSource).trim() : existing.merchant_or_source,
      notes !== undefined ? String(notes).trim() : existing.notes,
      nextDate,
      nextTime,
      nextOccurred,
      existing.id,
      req.user.id
    );

    const updated = db
      .prepare(`
        SELECT t.*, w.name AS wallet_name, w.provider AS wallet_provider, w.code AS wallet_code,
               tw.name AS target_wallet_name, tw.provider AS target_wallet_provider
        FROM transactions t
        JOIN wallets w ON w.id = t.wallet_id
        LEFT JOIN wallets tw ON tw.id = t.target_wallet_id
        WHERE t.id = ?
      `)
      .get(existing.id);

    res.json({ transaction: hydrateTransaction(updated) });
  });

  router.delete('/:id', (req, res) => {
    try {
      const result = deleteComplexTransaction(db, req.user.id, req.params.id);
      res.json(result);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  router.get('/export/csv', (req, res) => {
    const { whereSql, params } = buildFilterQuery(req.user.id, req.query || {});
    const rows = db
      .prepare(`
        SELECT t.*, w.name AS wallet_name, w.provider AS wallet_provider, w.code AS wallet_code,
               tw.name AS target_wallet_name
        FROM transactions t
        JOIN wallets w ON w.id = t.wallet_id
        LEFT JOIN wallets tw ON tw.id = t.target_wallet_id
        WHERE ${whereSql}
        ORDER BY t.occurred_at DESC, t.id DESC
      `)
      .all(...params);

    const escapeCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Kode Transaksi',
      'Tanggal',
      'Jam (WIB)',
      'Tipe',
      'Kategori',
      'Judul',
      'Merchant / Sumber',
      'Kartu / Dompet',
      'Nominal (IDR)',
      'Biaya Admin',
      'Metode Catat',
      'Catatan',
    ];
    const lines = [headers.map(escapeCsv).join(',')];
    for (const r of rows) {
      lines.push(
        [
          r.trx_code,
          r.tx_date,
          r.tx_time,
          r.tx_type,
          r.category,
          r.title,
          r.merchant_or_source,
          r.target_wallet_name ? `${r.wallet_name} -> ${r.target_wallet_name}` : r.wallet_name,
          r.amount,
          r.fee_amount,
          r.recorded_via,
          r.notes,
        ]
          .map(escapeCsv)
          .join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="personal-budgeting-riwayat.csv"');
    res.send('\uFEFF' + lines.join('\n'));
  });

  return router;
}
