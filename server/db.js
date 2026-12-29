import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { buildOccurredAt, shiftJakartaDays, toJakartaParts } from './utils/datetime.js';

const DEFAULT_DB_PATH = process.env.VERCEL
  ? '/tmp/kasbiru.db'
  : path.resolve(process.cwd(), 'data', 'kasbiru.db');

export function createDatabase(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  initializeSchema(db);
  return db;
}

export function initializeSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      phone TEXT DEFAULT '',
      preferred_theme TEXT DEFAULT 'light',
      ai_provider TEXT DEFAULT 'built_in',
      ai_api_key TEXT DEFAULT '',
      monthly_stock_target INTEGER DEFAULT 3000000,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wallets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      account_number TEXT NOT NULL,
      holder_name TEXT NOT NULL,
      balance REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'IDR',
      card_tier TEXT DEFAULT 'Personal',
      monthly_limit REAL DEFAULT 0,
      is_primary INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('motor', 'mobil')),
      name TEXT NOT NULL,
      brand TEXT DEFAULT '',
      plate_number TEXT DEFAULT '',
      year INTEGER DEFAULT 2023,
      current_odometer INTEGER DEFAULT 0,
      next_service_odometer INTEGER DEFAULT 0,
      next_service_date TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      trx_code TEXT NOT NULL,
      wallet_id INTEGER NOT NULL,
      target_wallet_id INTEGER,
      tx_type TEXT NOT NULL CHECK (
        tx_type IN (
          'income',
          'expense',
          'service_motor',
          'service_mobil',
          'stock_buy',
          'stock_sell',
          'stock_dividend',
          'transfer'
        )
      ),
      category TEXT NOT NULL,
      sub_category TEXT DEFAULT '',
      title TEXT NOT NULL,
      merchant_or_source TEXT DEFAULT '',
      amount REAL NOT NULL,
      fee_amount REAL DEFAULT 0,
      occurred_at TEXT NOT NULL,
      tx_date TEXT NOT NULL,
      tx_time TEXT NOT NULL,
      recorded_via TEXT NOT NULL DEFAULT 'manual',
      ai_prompt TEXT DEFAULT '',
      ai_confidence REAL DEFAULT 1,
      notes TEXT DEFAULT '',
      metadata_json TEXT DEFAULT '{}',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
      FOREIGN KEY (target_wallet_id) REFERENCES wallets(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS vehicle_services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      vehicle_id INTEGER,
      transaction_id INTEGER,
      wallet_id INTEGER NOT NULL,
      vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('motor', 'mobil')),
      vehicle_label TEXT NOT NULL,
      service_type TEXT NOT NULL,
      workshop_name TEXT DEFAULT '',
      odometer_km INTEGER DEFAULT 0,
      next_service_km INTEGER DEFAULT 0,
      next_service_date TEXT DEFAULT '',
      parts_cost REAL DEFAULT 0,
      labor_cost REAL DEFAULT 0,
      total_cost REAL NOT NULL,
      items_json TEXT DEFAULT '[]',
      notes TEXT DEFAULT '',
      serviced_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
      FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
      FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS stock_holdings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      ticker TEXT NOT NULL,
      company_name TEXT NOT NULL,
      sector TEXT DEFAULT 'Keuangan',
      market TEXT DEFAULT 'IDX',
      lots INTEGER NOT NULL DEFAULT 0,
      shares INTEGER NOT NULL DEFAULT 0,
      avg_buy_price REAL NOT NULL DEFAULT 0,
      current_price REAL NOT NULL DEFAULT 0,
      total_invested REAL NOT NULL DEFAULT 0,
      total_dividends REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, ticker),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS stock_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      holding_id INTEGER,
      transaction_id INTEGER,
      wallet_id INTEGER NOT NULL,
      action TEXT NOT NULL CHECK (action IN ('BUY', 'SELL', 'DIVIDEND')),
      ticker TEXT NOT NULL,
      lots INTEGER NOT NULL DEFAULT 0,
      shares INTEGER NOT NULL DEFAULT 0,
      price_per_share REAL NOT NULL DEFAULT 0,
      gross_amount REAL NOT NULL,
      broker_fee REAL DEFAULT 0,
      net_amount REAL NOT NULL,
      executed_at TEXT NOT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (holding_id) REFERENCES stock_holdings(id) ON DELETE SET NULL,
      FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
      FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      category TEXT NOT NULL,
      monthly_limit REAL NOT NULL,
      alert_threshold INTEGER DEFAULT 80,
      color_token TEXT DEFAULT 'blue',
      created_at TEXT NOT NULL,
      UNIQUE(user_id, category),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS savings_goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'Tabungan',
      target_amount REAL NOT NULL,
      current_amount REAL NOT NULL DEFAULT 0,
      target_date TEXT DEFAULT '',
      linked_wallet_id INTEGER,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (linked_wallet_id) REFERENCES wallets(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_wallets_user ON wallets(user_id, sort_order);
    CREATE INDEX IF NOT EXISTS idx_tx_user_date ON transactions(user_id, occurred_at DESC);
    CREATE INDEX IF NOT EXISTS idx_tx_wallet ON transactions(wallet_id);
    CREATE INDEX IF NOT EXISTS idx_tx_type ON transactions(user_id, tx_type);
    CREATE INDEX IF NOT EXISTS idx_vs_user ON vehicle_services(user_id, serviced_at DESC);
    CREATE INDEX IF NOT EXISTS idx_st_user ON stock_transactions(user_id, executed_at DESC);
  `);
}

export function generateTrxCode(prefix = 'KB') {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  return `${prefix}-${stamp}-${rand}`;
}

export function createDefaultWallets(db, userId, fullName, initialBalances = {}) {
  const now = toJakartaParts().iso;
  const holder = String(fullName || 'Pengguna KasBiru').toUpperCase();
  const insertWallet = db.prepare(`
    INSERT INTO wallets (
      user_id, code, name, provider, account_number, holder_name,
      balance, currency, card_tier, monthly_limit, is_primary, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'IDR', ?, ?, ?, ?, ?, ?)
  `);

  const defaults = [
    {
      code: 'BCA',
      name: 'Kartu BCA',
      provider: 'bca',
      account_number: '5240 8891 3402',
      balance: Number(initialBalances.bca ?? 0),
      card_tier: 'Tahapan Xpresi / Debit Blue',
      monthly_limit: 25000000,
      is_primary: 1,
      sort_order: 1,
    },
    {
      code: 'GOPAY',
      name: 'GoPay Wallet',
      provider: 'gopay',
      account_number: '0812-8840-9210',
      balance: Number(initialBalances.gopay ?? 0),
      card_tier: 'GoPay Plus Verified',
      monthly_limit: 10000000,
      is_primary: 0,
      sort_order: 2,
    },
    {
      code: 'OCBC',
      name: 'Kartu OCBC',
      provider: 'ocbc',
      account_number: '4109 7720 1185',
      balance: Number(initialBalances.ocbc ?? 0),
      card_tier: 'OCBC Nyala Platinum',
      monthly_limit: 30000000,
      is_primary: 0,
      sort_order: 3,
    },
  ];

  const created = [];
  for (const w of defaults) {
    const res = insertWallet.run(
      userId,
      w.code,
      w.name,
      w.provider,
      w.account_number,
      holder,
      w.balance,
      w.card_tier,
      w.monthly_limit,
      w.is_primary,
      w.sort_order,
      now,
      now
    );
    created.push({ id: Number(res.lastInsertRowid), ...w });
  }
  return created;
}

export function seedStarterWorkspace(db, userId, fullName, withRichDemo = false) {
  const existingWallets = db
    .prepare('SELECT * FROM wallets WHERE user_id = ? ORDER BY sort_order ASC')
    .all(userId);

  let wallets = existingWallets;
  if (wallets.length === 0) {
    wallets = createDefaultWallets(
      db,
      userId,
      fullName,
      withRichDemo
        ? { bca: 24850000, gopay: 2465000, ocbc: 18200000 }
        : { bca: 5000000, gopay: 750000, ocbc: 3500000 }
    );
  } else if (withRichDemo) {
    const updateBal = db.prepare('UPDATE wallets SET balance = ?, updated_at = ? WHERE id = ?');
    const now = toJakartaParts().iso;
    for (const w of wallets) {
      if (w.provider === 'bca') updateBal.run(24850000, now, w.id);
      if (w.provider === 'gopay') updateBal.run(2465000, now, w.id);
      if (w.provider === 'ocbc') updateBal.run(18200000, now, w.id);
    }
  }

  const walletByProvider = {};
  for (const w of wallets) {
    walletByProvider[w.provider] = w;
  }
  const bca = walletByProvider.bca || wallets[0];
  const gopay = walletByProvider.gopay || wallets[0];
  const ocbc = walletByProvider.ocbc || wallets[0];

  const nowIso = toJakartaParts().iso;

  const existingBudgets = db.prepare('SELECT COUNT(*) as c FROM budgets WHERE user_id = ?').get(userId);
  if (existingBudgets.c === 0) {
    const insertBudget = db.prepare(`
      INSERT INTO budgets (user_id, category, monthly_limit, alert_threshold, color_token, created_at)
      VALUES (?, ?, ?, 80, ?, ?)
    `);
    const starterBudgets = [
      ['Makanan & Minuman', 3500000, 'blue'],
      ['Transportasi & BBM', 1500000, 'sky'],
      ['Servis Kendaraan', 2500000, 'indigo'],
      ['Belanja & Kebutuhan', 2500000, 'cyan'],
      ['Nabung Saham', 5000000, 'emerald'],
    ];
    for (const [cat, limit, token] of starterBudgets) {
      insertBudget.run(userId, cat, limit, token, nowIso);
    }
  }

  if (!withRichDemo) {
    return;
  }

  const existingTx = db.prepare('SELECT COUNT(*) as c FROM transactions WHERE user_id = ?').get(userId);
  if (existingTx.c > 0) {
    return;
  }

  // Vehicles
  const insertVehicle = db.prepare(`
    INSERT INTO vehicles (
      user_id, type, name, brand, plate_number, year, current_odometer,
      next_service_odometer, next_service_date, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const motorRes = insertVehicle.run(
    userId,
    'motor',
    'Honda Beat',
    'Honda',
    'B 4821 KBR',
    2024,
    14650,
    16500,
    shiftJakartaDays(45).date,
    'Motor harian Honda Beat — ganti oli MPX2 rutin tiap 2.000 km',
    nowIso,
    nowIso
  );
  const mobilRes = insertVehicle.run(
    userId,
    'mobil',
    'Daihatsu Sigra',
    'Daihatsu',
    'B 1945 BRU',
    2023,
    32400,
    37500,
    shiftJakartaDays(90).date,
    'Mobil keluarga Daihatsu Sigra — servis berkala Astra Daihatsu',
    nowIso,
    nowIso
  );
  const motorId = Number(motorRes.lastInsertRowid);
  const mobilId = Number(mobilRes.lastInsertRowid);

  const insertTx = db.prepare(`
    INSERT INTO transactions (
      user_id, trx_code, wallet_id, target_wallet_id, tx_type, category, sub_category,
      title, merchant_or_source, amount, fee_amount, occurred_at, tx_date, tx_time,
      recorded_via, ai_prompt, ai_confidence, notes, metadata_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertService = db.prepare(`
    INSERT INTO vehicle_services (
      user_id, vehicle_id, transaction_id, wallet_id, vehicle_type, vehicle_label,
      service_type, workshop_name, odometer_km, next_service_km, next_service_date,
      parts_cost, labor_cost, total_cost, items_json, notes, serviced_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertHolding = db.prepare(`
    INSERT INTO stock_holdings (
      user_id, ticker, company_name, sector, market, lots, shares,
      avg_buy_price, current_price, total_invested, total_dividends, updated_at
    ) VALUES (?, ?, ?, ?, 'IDX', ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertStockTx = db.prepare(`
    INSERT INTO stock_transactions (
      user_id, holding_id, transaction_id, wallet_id, action, ticker,
      lots, shares, price_per_share, gross_amount, broker_fee, net_amount, executed_at, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Sample Stock Holdings
  const holdingsData = [
    ['BBCA', 'Bank Central Asia Tbk', 'Keuangan', 12, 1200, 9650, 10125, 11580000, 420000],
    ['BBRI', 'Bank Rakyat Indonesia Tbk', 'Keuangan', 15, 1500, 4780, 5050, 7170000, 315000],
    ['BMRI', 'Bank Mandiri (Persero) Tbk', 'Keuangan', 10, 1000, 6200, 6450, 6200000, 210000],
    ['TLKM', 'Telkom Indonesia Tbk', 'Infrastruktur', 20, 2000, 3150, 3280, 6300000, 185000],
  ];

  const holdingIds = {};
  for (const [ticker, name, sector, lots, shares, avg, curr, invested, div] of holdingsData) {
    const res = insertHolding.run(userId, ticker, name, sector, lots, shares, avg, curr, invested, div, nowIso);
    holdingIds[ticker] = Number(res.lastInsertRowid);
  }

  // Sample Transactions with exact Jakarta dates and times
  const t1 = shiftJakartaDays(-6, '08:15:22');
  insertTx.run(
    userId, generateTrxCode('INC'), bca.id, null, 'income', 'Gaji & Tunjangan', 'Gaji Pokok',
    'Gaji Bulanan Perusahaan', 'PT Nusantara Digital', 18500000, 0,
    t1.iso, t1.date, t1.time, 'manual', '', 1,
    'Transfer payroll bulanan masuk rekening BCA',
    JSON.stringify({ source: 'Payroll', period: 'Desember 2026' }), nowIso
  );

  const t2 = shiftJakartaDays(-4, '19:42:10');
  insertTx.run(
    userId, generateTrxCode('INC'), ocbc.id, null, 'income', 'Freelance & Bonus', 'Konsultasi',
    'Fee Desain Produk & Konsultasi', 'Studio Karsa', 4750000, 0,
    t2.iso, t2.date, t2.time, 'ai_auto', 'Terima fee desain 4.75jt masuk ke OCBC', 0.97,
    'Masuk ke OCBC Nyala untuk tabungan proyek',
    JSON.stringify({ client: 'Studio Karsa' }), nowIso
  );

  const t3 = shiftJakartaDays(-3, '10:18:45');
  const txMotor = insertTx.run(
    userId, generateTrxCode('SRV'), gopay.id, null, 'service_motor', 'Servis Kendaraan', 'Servis Motor',
    'Servis CVT & Ganti Oli Honda Beat', 'AHASS Honda Motor', 245000, 0,
    t3.iso, t3.date, t3.time, 'ai_auto', 'Servis motor beat ganti oli dan cvt 245rb pakai gopay di ahass km 14650', 0.96,
    'Tarikan kembali halus, ganti oli MPX2 dan pembersihan CVT',
    JSON.stringify({
      vehicleType: 'motor',
      vehicleName: 'Honda Beat',
      odometerKm: 14650,
      workshop: 'AHASS Honda Motor',
      partsCost: 165000,
      laborCost: 80000,
      items: ['Oli MPX2 0.8L', 'V-Belt & Roller Check', 'Jasa Servis CVT'],
    }),
    nowIso
  );
  insertService.run(
    userId, motorId, Number(txMotor.lastInsertRowid), gopay.id, 'motor', 'Honda Beat (B 4821 KBR)',
    'Servis Berkala + Ganti Oli + CVT', 'AHASS Honda Motor', 14650, 16500, shiftJakartaDays(45).date,
    165000, 80000, 245000, JSON.stringify(['Oli MPX2 0.8L (Rp 75.000)', 'Filter Udara (Rp 90.000)', 'Jasa Servis CVT (Rp 80.000)']),
    'Ganti oli rutin dan pembersihan CVT', t3.iso, nowIso
  );

  const t4 = shiftJakartaDays(-2, '14:05:33');
  const txMobil = insertTx.run(
    userId, generateTrxCode('SRV'), ocbc.id, null, 'service_mobil', 'Servis Kendaraan', 'Servis Mobil',
    'Servis Berkala 30rb KM + Spooring Daihatsu Sigra', 'Astra Daihatsu BSD', 1850000, 0,
    t4.iso, t4.date, t4.time, 'manual', '', 1,
    'Servis berkala Daihatsu Sigra lengkap oli full synthetic dan spooring',
    JSON.stringify({
      vehicleType: 'mobil',
      vehicleName: 'Daihatsu Sigra',
      odometerKm: 32400,
      workshop: 'Astra Daihatsu BSD',
      partsCost: 1250000,
      laborCost: 600000,
      items: ['Oli 0W-20 4L', 'Filter Oli & Kabin', 'Spooring & Balancing'],
    }),
    nowIso
  );
  insertService.run(
    userId, mobilId, Number(txMobil.lastInsertRowid), ocbc.id, 'mobil', 'Daihatsu Sigra (B 1945 BRU)',
    'Servis Berkala + Ganti Oli + Spooring', 'Astra Daihatsu BSD', 32400, 37500, shiftJakartaDays(90).date,
    1250000, 600000, 1850000, JSON.stringify(['Oli 0W-20 (Rp 720.000)', 'Filter Oli + AC (Rp 530.000)', 'Jasa + Spooring (Rp 600.000)']),
    'Kondisi rem masih 75%, tekanan ban normal', t4.iso, nowIso
  );

  const t5 = shiftJakartaDays(-1, '09:30:15');
  const txStock1 = insertTx.run(
    userId, generateTrxCode('STK'), bca.id, null, 'stock_buy', 'Nabung Saham', 'IDX Bluechip',
    'Nabung Saham BBCA (3 Lot @ Rp 9.900)', 'Stockbit / BCA Sekuritas', 2974455, 4455,
    t5.iso, t5.date, t5.time, 'ai_auto', 'Nabung saham BBCA 3 lot di harga 9900 pakai BCA', 0.98,
    'DCA rutin bulanan saham perbankan bluechip',
    JSON.stringify({ ticker: 'BBCA', lots: 3, shares: 300, pricePerShare: 9900, brokerFee: 4455 }),
    nowIso
  );
  insertStockTx.run(
    userId, holdingIds.BBCA, Number(txStock1.lastInsertRowid), bca.id, 'BUY', 'BBCA',
    3, 300, 9900, 2970000, 4455, 2974455, t5.iso, 'DCA rutin bulanan BBCA', nowIso
  );

  const t6 = shiftJakartaDays(-1, '16:22:08');
  const txStock2 = insertTx.run(
    userId, generateTrxCode('STK'), ocbc.id, null, 'stock_buy', 'Nabung Saham', 'IDX BUMN',
    'Nabung Saham BBRI (5 Lot @ Rp 4.850)', 'OCBC Sekuritas', 2428638, 3638,
    t6.iso, t6.date, t6.time, 'manual', '', 1,
    'Akumulasi dividen yield BBRI',
    JSON.stringify({ ticker: 'BBRI', lots: 5, shares: 500, pricePerShare: 4850, brokerFee: 3638 }),
    nowIso
  );
  insertStockTx.run(
    userId, holdingIds.BBRI, Number(txStock2.lastInsertRowid), ocbc.id, 'BUY', 'BBRI',
    5, 500, 4850, 2425000, 3638, 2428638, t6.iso, 'Akumulasi dividen yield BBRI', nowIso
  );

  const t7 = shiftJakartaDays(-1, '12:48:19');
  insertTx.run(
    userId, generateTrxCode('EXP'), gopay.id, null, 'expense', 'Makanan & Minuman', 'Makan Siang',
    'Makan Siang & Kopi Kenangan', 'Kopi Kenangan / Soto Betawi', 118000, 0,
    t7.iso, t7.date, t7.time, 'ai_auto', 'Makan siang sama kopi kenangan 118rb pakai gopay', 0.95,
    'Pembayaran QRIS GoPay',
    JSON.stringify({ paymentMethod: 'QRIS GoPay', items: ['Soto Betawi Rp 78.000', 'Kopi Kenangan Mantan Rp 40.000'] }),
    nowIso
  );

  const t8 = shiftJakartaDays(0, '07:45:12');
  insertTx.run(
    userId, generateTrxCode('EXP'), gopay.id, null, 'expense', 'Transportasi & BBM', 'BBM',
    'Isi BBM Shell V-Power', 'Shell SPBU', 165000, 0,
    t8.iso, t8.date, t8.time, 'ai_auto', 'Isi bensin shell 165rb pakai gopay tadi pagi jam 07:45', 0.96,
    'Full tank motor & cadangan',
    JSON.stringify({ fuelType: 'Shell V-Power', liters: 11.2 }),
    nowIso
  );

  const t9 = shiftJakartaDays(0, '10:05:40');
  insertTx.run(
    userId, generateTrxCode('DIV'), bca.id, null, 'stock_dividend', 'Dividen Saham', 'Dividen Tunai',
    'Dividen Tunai Saham BBCA', 'PT Bank Central Asia Tbk', 420000, 0,
    t9.iso, t9.date, t9.time, 'manual', '', 1,
    'Dividen interim masuk otomatis ke RDN/BCA',
    JSON.stringify({ ticker: 'BBCA', shares: 1200, dividendPerShare: 350 }),
    nowIso
  );

  const t10 = shiftJakartaDays(0, '13:15:04');
  insertTx.run(
    userId, generateTrxCode('EXP'), bca.id, null, 'expense', 'Belanja & Kebutuhan', 'Groceries',
    'Belanja Bulanan Rumah Tangga', 'Superindo', 685000, 0,
    t10.iso, t10.date, t10.time, 'manual', '', 1,
    'Kebutuhan dapur, buah segar, deterjen, dan stok rumah',
    JSON.stringify({ items: ['Beras 5kg', 'Buah & Sayur', 'Kebutuhan Rumah'] }),
    nowIso
  );

  // Savings goals
  const insertGoal = db.prepare(`
    INSERT INTO savings_goals (
      user_id, title, category, target_amount, current_amount, target_date, linked_wallet_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertGoal.run(userId, 'Dana Darurat 6 Bulan', 'Dana Darurat', 60000000, 32500000, '2027-06-30', bca.id, nowIso);
  insertGoal.run(userId, 'Target Nabung Saham 50 Juta', 'Investasi Saham', 50000000, 31250000, '2027-12-31', ocbc.id, nowIso);
  insertGoal.run(userId, 'Dana Pajak & Servis Tahunan', 'Kendaraan', 8000000, 4200000, '2027-04-15', gopay.id, nowIso);
}
