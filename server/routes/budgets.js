import express from 'express';
import { toJakartaParts } from '../utils/datetime.js';

export function createBudgetsRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const monthPrefix = toJakartaParts().date.slice(0, 7);
    const budgetsRaw = db
      .prepare('SELECT * FROM budgets WHERE user_id = ? ORDER BY id ASC')
      .all(req.user.id);

    const spentRows = db
      .prepare(`
        SELECT category, SUM(amount) AS spent
        FROM transactions
        WHERE user_id = ? AND tx_date LIKE ? AND tx_type IN ('expense', 'service_motor', 'service_mobil', 'stock_buy')
        GROUP BY category
      `)
      .all(req.user.id, `${monthPrefix}%`);
    const spentMap = new Map(spentRows.map((r) => [r.category, Number(r.spent || 0)]));

    const budgets = budgetsRaw.map((b) => {
      const spent = spentMap.get(b.category) || 0;
      const percent = b.monthly_limit > 0 ? Math.round((spent / b.monthly_limit) * 100) : 0;
      return {
        id: b.id,
        category: b.category,
        monthlyLimit: b.monthly_limit,
        spent,
        percent,
        alertThreshold: b.alert_threshold,
        colorToken: b.color_token,
      };
    });

    const goals = db
      .prepare(`
        SELECT g.*, w.name AS wallet_name, w.provider AS wallet_provider
        FROM savings_goals g
        LEFT JOIN wallets w ON w.id = g.linked_wallet_id
        WHERE g.user_id = ?
        ORDER BY g.id ASC
      `)
      .all(req.user.id);

    res.json({ budgets, goals });
  });

  router.post('/', (req, res) => {
    const { category, monthlyLimit, alertThreshold = 80, colorToken = 'blue' } = req.body || {};
    if (!category || Number(monthlyLimit) <= 0) {
      return res.status(400).json({ error: 'Kategori dan batas anggaran bulanan wajib diisi.' });
    }
    const nowIso = toJakartaParts().iso;
    db.prepare(`
      INSERT INTO budgets (user_id, category, monthly_limit, alert_threshold, color_token, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, category) DO UPDATE SET
        monthly_limit = excluded.monthly_limit,
        alert_threshold = excluded.alert_threshold,
        color_token = excluded.color_token
    `).run(req.user.id, String(category).trim(), Number(monthlyLimit), Number(alertThreshold), colorToken, nowIso);

    const saved = db
      .prepare('SELECT * FROM budgets WHERE user_id = ? AND category = ?')
      .get(req.user.id, String(category).trim());
    res.status(201).json({ budget: saved });
  });

  router.delete('/:id', (req, res) => {
    db.prepare('DELETE FROM budgets WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
    res.json({ ok: true });
  });

  router.post('/goals', (req, res) => {
    const { title, category = 'Tabungan', targetAmount, currentAmount = 0, targetDate = '', linkedWalletId = null } = req.body || {};
    if (!title || Number(targetAmount) <= 0) {
      return res.status(400).json({ error: 'Nama target dan nominal target wajib diisi.' });
    }
    const nowIso = toJakartaParts().iso;
    const info = db
      .prepare(`
        INSERT INTO savings_goals (
          user_id, title, category, target_amount, current_amount, target_date, linked_wallet_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        req.user.id,
        String(title).trim(),
        String(category).trim(),
        Number(targetAmount),
        Number(currentAmount || 0),
        String(targetDate || ''),
        linkedWalletId ? Number(linkedWalletId) : null,
        nowIso
      );
    const created = db.prepare('SELECT * FROM savings_goals WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ goal: created });
  });

  router.post('/goals/:id/contribute', (req, res) => {
    const amount = Number(req.body?.amount || 0);
    if (amount <= 0) {
      return res.status(400).json({ error: 'Nominal tambahan target harus lebih dari 0.' });
    }
    const goal = db
      .prepare('SELECT * FROM savings_goals WHERE id = ? AND user_id = ?')
      .get(Number(req.params.id), req.user.id);
    if (!goal) {
      return res.status(404).json({ error: 'Target tabungan tidak ditemukan.' });
    }
    db.prepare('UPDATE savings_goals SET current_amount = current_amount + ? WHERE id = ?').run(amount, goal.id);
    const updated = db.prepare('SELECT * FROM savings_goals WHERE id = ?').get(goal.id);
    res.json({ goal: updated });
  });

  router.delete('/goals/:id', (req, res) => {
    db.prepare('DELETE FROM savings_goals WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
    res.json({ ok: true });
  });

  return router;
}
