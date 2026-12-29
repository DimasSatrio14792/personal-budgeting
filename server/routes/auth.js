import express from 'express';
import { createDefaultWallets, seedStarterWorkspace } from '../db.js';
import { hashPassword, signToken, verifyPassword } from '../services/auth.js';
import { toJakartaParts } from '../utils/datetime.js';

function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    phone: user.phone || '',
    preferredTheme: user.preferred_theme || 'light',
    aiProvider: user.ai_provider || 'built_in',
    hasAiKey: Boolean(user.ai_api_key),
    monthlyStockTarget: Number(user.monthly_stock_target || 3000000),
    createdAt: user.created_at,
  };
}

function setAuthCookie(res, token) {
  res.cookie('kasbiru_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: '/',
  });
}

export function createAuthRouter(db, requireAuth) {
  const router = express.Router();

  router.post('/signup', (req, res) => {
    const {
      fullName,
      email,
      password,
      phone = '',
      preferredTheme = 'light',
      seedDemo = false,
      initialBalances = {},
    } = req.body || {};

    const cleanName = String(fullName || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Nama lengkap minimal 2 karakter.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Format email tidak valid.' });
    }
    if (cleanPass.length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }

    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (exists) {
      return res.status(409).json({ error: 'Email sudah terdaftar. Silakan Sign In.' });
    }

    const nowIso = toJakartaParts().iso;
    const passHash = hashPassword(cleanPass);
    const theme = ['light', 'dark', 'noir'].includes(preferredTheme) ? preferredTheme : 'light';

    const insertUser = db.prepare(`
      INSERT INTO users (
        full_name, email, password_hash, phone, preferred_theme, ai_provider, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'built_in', ?, ?)
    `);

    const info = insertUser.run(cleanName, cleanEmail, passHash, String(phone).trim(), theme, nowIso, nowIso);
    const userId = Number(info.lastInsertRowid);

    if (seedDemo) {
      seedStarterWorkspace(db, userId, cleanName, true);
    } else {
      createDefaultWallets(db, userId, cleanName, {
        bca: Number(initialBalances.bca ?? 5000000),
        gopay: Number(initialBalances.gopay ?? 750000),
        ocbc: Number(initialBalances.ocbc ?? 3500000),
      });
      seedStarterWorkspace(db, userId, cleanName, false);
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const token = signToken({ userId: user.id, email: user.email });
    setAuthCookie(res, token);

    return res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  });

  router.post('/signin', (req, res) => {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (!cleanEmail || !cleanPass) {
      return res.status(400).json({ error: 'Email dan password wajib diisi.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
    if (!user || !verifyPassword(cleanPass, user.password_hash)) {
      return res.status(401).json({ error: 'Email atau password salah.' });
    }

    const token = signToken({ userId: user.id, email: user.email });
    setAuthCookie(res, token);

    return res.json({
      token,
      user: sanitizeUser(user),
    });
  });

  router.post('/demo', (_req, res) => {
    const demoEmail = 'raka@kasbiru.id';
    let user = db.prepare('SELECT * FROM users WHERE email = ?').get(demoEmail);

    if (!user) {
      const nowIso = toJakartaParts().iso;
      const info = db
        .prepare(`
          INSERT INTO users (
            full_name, email, password_hash, phone, preferred_theme, ai_provider, created_at, updated_at
          ) VALUES (?, ?, ?, ?, 'light', 'built_in', ?, ?)
        `)
        .run('Raka Pratama', demoEmail, hashPassword('kasbiru123'), '081288409210', nowIso, nowIso);
      const userId = Number(info.lastInsertRowid);
      seedStarterWorkspace(db, userId, 'Raka Pratama', true);
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    }

    const token = signToken({ userId: user.id, email: user.email });
    setAuthCookie(res, token);

    return res.json({
      token,
      user: sanitizeUser(user),
    });
  });

  router.post('/signout', (_req, res) => {
    res.clearCookie('kasbiru_token', { path: '/' });
    res.json({ ok: true });
  });

  router.get('/me', requireAuth, (req, res) => {
    const full = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    res.json({ user: sanitizeUser(full) });
  });

  router.patch('/profile', requireAuth, (req, res) => {
    const { fullName, phone, preferredTheme, monthlyStockTarget, aiProvider, aiApiKey } = req.body || {};
    const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    const nowIso = toJakartaParts().iso;

    const nextName = fullName !== undefined ? String(fullName).trim() : current.full_name;
    if (nextName.length < 2) {
      return res.status(400).json({ error: 'Nama minimal 2 karakter.' });
    }
    const nextPhone = phone !== undefined ? String(phone).trim() : current.phone;
    const nextTheme = ['light', 'dark', 'noir'].includes(preferredTheme) ? preferredTheme : current.preferred_theme;
    const nextTarget =
      monthlyStockTarget !== undefined ? Math.max(0, Number(monthlyStockTarget) || 0) : current.monthly_stock_target;
    const nextProvider = aiProvider !== undefined ? String(aiProvider) : current.ai_provider;
    const nextKey = aiApiKey !== undefined ? String(aiApiKey).trim() : current.ai_api_key;

    db.prepare(`
      UPDATE users
      SET full_name = ?, phone = ?, preferred_theme = ?, monthly_stock_target = ?,
          ai_provider = ?, ai_api_key = ?, updated_at = ?
      WHERE id = ?
    `).run(nextName, nextPhone, nextTheme, nextTarget, nextProvider, nextKey, nowIso, req.user.id);

    if (fullName !== undefined) {
      db.prepare('UPDATE wallets SET holder_name = ?, updated_at = ? WHERE user_id = ?').run(
        nextName.toUpperCase(),
        nowIso,
        req.user.id
      );
    }

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    res.json({ user: sanitizeUser(updated) });
  });

  router.post('/load-demo', requireAuth, (req, res) => {
    seedStarterWorkspace(db, req.user.id, req.user.full_name, true);
    res.json({ ok: true, message: 'Data simulasi lengkap berhasil ditambahkan ke akun Anda.' });
  });

  return router;
}
