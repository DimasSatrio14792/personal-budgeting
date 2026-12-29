import express from 'express';
import { recordComplexTransaction } from '../services/ledger.js';
import { toJakartaParts } from '../utils/datetime.js';

export function createWalletsRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const wallets = db
      .prepare('SELECT * FROM wallets WHERE user_id = ? ORDER BY sort_order ASC, id ASC')
      .all(req.user.id);
    res.json({
      wallets: wallets.map((w) => ({
        id: w.id,
        code: w.code,
        name: w.name,
        provider: w.provider,
        accountNumber: w.account_number,
        holderName: w.holder_name,
        balance: Number(w.balance),
        currency: w.currency,
        cardTier: w.card_tier,
        monthlyLimit: Number(w.monthly_limit),
        isPrimary: Boolean(w.is_primary),
      })),
    });
  });

  router.post('/', (req, res) => {
    const { code, name, provider = 'other', accountNumber, balance = 0, cardTier = 'Custom Card', monthlyLimit = 10000000 } = req.body || {};
    if (!name || !code) {
      return res.status(400).json({ error: 'Nama dan kode kartu wajib diisi.' });
    }
    const nowIso = toJakartaParts().iso;
    const info = db
      .prepare(`
        INSERT INTO wallets (
          user_id, code, name, provider, account_number, holder_name,
          balance, currency, card_tier, monthly_limit, is_primary, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'IDR', ?, ?, 0, 99, ?, ?)
      `)
      .run(
        req.user.id,
        String(code).trim().toUpperCase().slice(0, 12),
        String(name).trim(),
        String(provider).toLowerCase(),
        String(accountNumber || '8800 1122 3344').trim(),
        req.user.full_name.toUpperCase(),
        Number(balance) || 0,
        String(cardTier).trim(),
        Number(monthlyLimit) || 0,
        nowIso,
        nowIso
      );

    const created = db.prepare('SELECT * FROM wallets WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ wallet: created });
  });

  router.patch('/:id', (req, res) => {
    const wallet = db
      .prepare('SELECT * FROM wallets WHERE id = ? AND user_id = ?')
      .get(Number(req.params.id), req.user.id);
    if (!wallet) {
      return res.status(404).json({ error: 'Kartu tidak ditemukan.' });
    }

    const { balance, accountNumber, cardTier, monthlyLimit, name } = req.body || {};
    const nowIso = toJakartaParts().iso;
    db.prepare(`
      UPDATE wallets
      SET balance = ?, account_number = ?, card_tier = ?, monthly_limit = ?, name = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `).run(
      balance !== undefined ? Number(balance) : wallet.balance,
      accountNumber !== undefined ? String(accountNumber).trim() : wallet.account_number,
      cardTier !== undefined ? String(cardTier).trim() : wallet.card_tier,
      monthlyLimit !== undefined ? Number(monthlyLimit) : wallet.monthly_limit,
      name !== undefined ? String(name).trim() : wallet.name,
      nowIso,
      wallet.id,
      req.user.id
    );

    const updated = db.prepare('SELECT * FROM wallets WHERE id = ?').get(wallet.id);
    res.json({ wallet: updated });
  });

  router.post('/transfer', (req, res) => {
    try {
      const { fromWalletId, toWalletId, amount, feeAmount = 0, notes = '', txDate, txTime } = req.body || {};
      const src = db.prepare('SELECT * FROM wallets WHERE id = ? AND user_id = ?').get(Number(fromWalletId), req.user.id);
      const dst = db.prepare('SELECT * FROM wallets WHERE id = ? AND user_id = ?').get(Number(toWalletId), req.user.id);
      if (!src || !dst) {
        return res.status(404).json({ error: 'Kartu asal atau tujuan tidak ditemukan.' });
      }
      const result = recordComplexTransaction(db, req.user.id, {
        walletId: src.id,
        targetWalletId: dst.id,
        txType: 'transfer',
        category: 'Transfer Antar Kartu',
        subCategory: `${src.code} → ${dst.code}`,
        title: `Transfer ${src.name} ke ${dst.name}`,
        merchantOrSource: `${src.code} → ${dst.code}`,
        amount: Number(amount),
        feeAmount: Number(feeAmount || 0),
        txDate,
        txTime,
        recordedVia: 'transfer',
        notes,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  return router;
}
