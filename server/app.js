import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { createDatabase } from './db.js';
import { createAuthMiddleware } from './services/auth.js';
import { createAuthRouter } from './routes/auth.js';
import { createDashboardRouter } from './routes/dashboard.js';
import { createWalletsRouter } from './routes/wallets.js';
import { createTransactionsRouter } from './routes/transactions.js';
import { createAiRouter } from './routes/ai.js';
import { createVehiclesRouter } from './routes/vehicles.js';
import { createStocksRouter } from './routes/stocks.js';
import { createBudgetsRouter } from './routes/budgets.js';

export function createApp(options = {}) {
  const db = options.db || createDatabase(options.dbPath);
  const app = express();

  app.use(
    cors({
      origin: true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  const requireAuth = createAuthMiddleware(db);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'kasbiru-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', createAuthRouter(db, requireAuth));
  app.use('/api/dashboard', requireAuth, createDashboardRouter(db));
  app.use('/api/wallets', requireAuth, createWalletsRouter(db));
  app.use('/api/transactions', requireAuth, createTransactionsRouter(db));
  app.use('/api/ai', requireAuth, createAiRouter(db));
  app.use('/api/vehicles', requireAuth, createVehiclesRouter(db));
  app.use('/api/stocks', requireAuth, createStocksRouter(db));
  app.use('/api/budgets', requireAuth, createBudgetsRouter(db));

  // Serve built frontend in production when dist exists
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir) && !options.apiOnly) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('[KasBiru API Error]', err);
    res.status(err.status || 500).json({ error: err.message || 'Terjadi kesalahan internal server.' });
  });

  return { app, db };
}
