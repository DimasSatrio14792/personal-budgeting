import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

let cachedSecret = null;

function getSecret() {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  if (cachedSecret) return cachedSecret;

  const secretPath = process.env.VERCEL
    ? '/tmp/.pb_auth_secret'
    : path.resolve(process.cwd(), 'data', '.auth_secret');
  try {
    if (fs.existsSync(secretPath)) {
      cachedSecret = fs.readFileSync(secretPath, 'utf8').trim();
      if (cachedSecret) return cachedSecret;
    }
    fs.mkdirSync(path.dirname(secretPath), { recursive: true });
    cachedSecret = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, cachedSecret, { mode: 0o600 });
    return cachedSecret;
  } catch {
    cachedSecret = crypto.randomBytes(32).toString('hex');
    return cachedSecret;
  }
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

export function signToken(payload, ttlSeconds = 60 * 60 * 24 * 7) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64url(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + ttlSeconds,
    })
  );
  const signature = crypto
    .createHmac('sha256', getSecret())
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(`${header}.${body}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (parsed.exp && Math.floor(Date.now() / 1000) > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function extractTokenFromRequest(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie || '';
  for (const chunk of cookieHeader.split(';')) {
    const [k, ...rest] = chunk.trim().split('=');
    if (k === 'kasbiru_token') {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

export function createAuthMiddleware(db) {
  return (req, res, next) => {
    const token = extractTokenFromRequest(req);
    const decoded = verifyToken(token);
    if (!decoded || !decoded.userId) {
      return res.status(401).json({ error: 'Sesi tidak valid atau sudah berakhir. Silakan Sign In kembali.' });
    }
    const user = db
      .prepare(
        'SELECT id, full_name, email, phone, preferred_theme, ai_provider, monthly_stock_target, created_at FROM users WHERE id = ?'
      )
      .get(decoded.userId);
    if (!user) {
      return res.status(401).json({ error: 'Akun tidak ditemukan.' });
    }
    req.user = user;
    next();
  };
}
