import express from 'express';
import { parseFinancePromptWithAI } from '../services/aiParser.js';
import { recordComplexTransaction } from '../services/ledger.js';
import { toJakartaParts } from '../utils/datetime.js';

export function createAiRouter(db) {
  const router = express.Router();

  router.post('/auto-record', async (req, res) => {
    try {
      const { prompt, autoCommit = true } = req.body || {};
      const cleanPrompt = String(prompt || '').trim();
      if (cleanPrompt.length < 3) {
        return res.status(400).json({ error: 'Tuliskan deskripsi transaksi agar AI dapat mencatatnya.' });
      }

      const wallets = db
        .prepare('SELECT * FROM wallets WHERE user_id = ? ORDER BY sort_order ASC, id ASC')
        .all(req.user.id);
      if (wallets.length === 0) {
        return res.status(400).json({ error: 'Belum ada kartu atau dompet terdaftar.' });
      }

      const userSettings = db
        .prepare('SELECT ai_provider, ai_api_key FROM users WHERE id = ?')
        .get(req.user.id);

      const parsed = await parseFinancePromptWithAI({
        prompt: cleanPrompt,
        wallets,
        aiProvider: userSettings?.ai_provider,
        aiApiKey: userSettings?.ai_api_key,
      });

      if (!parsed.items || parsed.items.length === 0) {
        return res.status(422).json({
          error:
            'AI belum mendeteksi nominal uang pada kalimat tersebut. Contoh: "Ganti oli motor 85rb pakai GoPay" atau "Nabung saham BBCA 2 lot harga 9900 pakai BCA".',
        });
      }

      if (!autoCommit) {
        const walletMap = new Map(wallets.map((w) => [w.id, w]));
        return res.json({
          engine: parsed.engine,
          committed: false,
          previewItems: parsed.items.map((item) => ({
            ...item,
            walletName: walletMap.get(item.walletId)?.name || 'Kartu',
            walletProvider: walletMap.get(item.walletId)?.provider || 'bca',
          })),
        });
      }

      const recorded = [];
      for (const item of parsed.items) {
        const created = recordComplexTransaction(db, req.user.id, item);
        recorded.push(created.transaction);
      }

      const updatedWallets = db
        .prepare('SELECT * FROM wallets WHERE user_id = ? ORDER BY sort_order ASC, id ASC')
        .all(req.user.id);

      res.status(201).json({
        engine: parsed.engine,
        committed: true,
        count: recorded.length,
        transactions: recorded,
        wallets: updatedWallets.map((w) => ({
          id: w.id,
          code: w.code,
          name: w.name,
          provider: w.provider,
          balance: Number(w.balance),
        })),
      });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || 'Gagal memproses AI Auto-Catat.' });
    }
  });

  router.get('/insights', (req, res) => {
    const userId = req.user.id;
    const monthPrefix = toJakartaParts().date.slice(0, 7);

    const wallets = db.prepare('SELECT * FROM wallets WHERE user_id = ?').all(userId);
    const totalCash = wallets.reduce((s, w) => s + Number(w.balance || 0), 0);

    const stats = db
      .prepare(`
        SELECT
          SUM(CASE WHEN tx_type IN ('income', 'stock_dividend') THEN amount ELSE 0 END) AS income,
          SUM(CASE WHEN tx_type = 'expense' THEN amount ELSE 0 END) AS expense,
          SUM(CASE WHEN tx_type IN ('service_motor', 'service_mobil') THEN amount ELSE 0 END) AS vehicle_service,
          SUM(CASE WHEN tx_type = 'stock_buy' THEN amount ELSE 0 END) AS stock_buy
        FROM transactions
        WHERE user_id = ? AND tx_date LIKE ?
      `)
      .get(userId, `${monthPrefix}%`);

    const holdings = db.prepare('SELECT * FROM stock_holdings WHERE user_id = ?').all(userId);
    const stockValue = holdings.reduce((s, h) => s + h.shares * h.current_price, 0);
    const stockInvested = holdings.reduce((s, h) => s + h.total_invested, 0);

    const insights = [];
    const income = Number(stats?.income || 0);
    const expense = Number(stats?.expense || 0);
    const stockBuy = Number(stats?.stock_buy || 0);
    const serviceSpend = Number(stats?.vehicle_service || 0);

    if (income > 0) {
      const saveRatio = Math.round(((income - expense - serviceSpend) / income) * 100);
      insights.push({
        level: saveRatio >= 30 ? 'positive' : saveRatio >= 15 ? 'info' : 'warning',
        title: `Rasio Surplus Bulan Ini: ${saveRatio}%`,
        detail:
          saveRatio >= 30
            ? 'Arus kas sangat sehat! Sebagian surplus bisa diarahkan ke nabung saham bluechip atau dana darurat.'
            : 'Pengeluaran bulan ini cukup tinggi. Pantau pos makanan & belanja harian agar target tabungan tetap aman.',
      });
    }

    if (stockInvested > 0) {
      const gain = stockValue - stockInvested;
      const pct = ((gain / stockInvested) * 100).toFixed(1);
      insights.push({
        level: gain >= 0 ? 'positive' : 'info',
        title: `Portofolio Saham ${gain >= 0 ? 'Untung' : 'Koreksi'} ${pct}%`,
        detail: `Total modal nabung saham Rp ${stockInvested.toLocaleString('id-ID')} dengan nilai pasar Rp ${stockValue.toLocaleString('id-ID')}.`,
      });
    } else if (stockBuy === 0) {
      insights.push({
        level: 'info',
        title: 'Mulai Rutin Nabung Saham',
        detail: 'Ketik misalnya "Nabung saham BBCA 1 lot pakai BCA" di kolom AI Auto-Catat untuk mencatat investasi pertamamu.',
      });
    }

    if (serviceSpend > 0) {
      insights.push({
        level: 'info',
        title: `Total Biaya Servis Kendaraan: Rp ${serviceSpend.toLocaleString('id-ID')}`,
        detail: 'Semua histori odometer, sparepart, dan jadwal servis berikutnya tersimpan rapi di menu Garasi.',
      });
    }

    const gopay = wallets.find((w) => w.provider === 'gopay');
    if (gopay && gopay.balance < 300000 && totalCash > 1000000) {
      insights.push({
        level: 'warning',
        title: 'Saldo GoPay Mulai Menipis',
        detail: `Saldo GoPay saat ini Rp ${Number(gopay.balance).toLocaleString('id-ID')}. Anda bisa top up cepat dari BCA atau ketik "Top up GoPay dari BCA 500rb".`,
      });
    }

    res.json({ insights });
  });

  return router;
}
