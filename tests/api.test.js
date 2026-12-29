import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server/app.js';
import { createDatabase } from '../server/db.js';

function requestJson(baseUrl, method, urlPath, body, token) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, baseUrl);
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      url,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = data ? JSON.parse(data) : null;
          } catch {
            parsed = data;
          }
          resolve({ status: res.statusCode, data: parsed, headers: res.headers });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('KasBiru full backend lifecycle: auth, BCA/GoPay/OCBC wallets, AI auto-record, stocks, motor/mobil service, delete reversal', async () => {
  const db = createDatabase(':memory:');
  const { app } = createApp({ db, apiOnly: true });
  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Health check
    const health = await requestJson(baseUrl, 'GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);

    // 2. Sign up new user with custom balances for BCA, GoPay, OCBC
    const signup = await requestJson(baseUrl, 'POST', '/api/auth/signup', {
      fullName: 'Andi Wijaya',
      email: 'andi@example.com',
      password: 'password123',
      preferredTheme: 'dark',
      initialBalances: { bca: 10000000, gopay: 1000000, ocbc: 5000000 },
    });
    assert.equal(signup.status, 201);
    assert.ok(signup.data.token);
    assert.equal(signup.data.user.fullName, 'Andi Wijaya');
    const token = signup.data.token;

    // 3. Dashboard loads with BCA, GoPay, OCBC cards
    const dash1 = await requestJson(baseUrl, 'GET', '/api/dashboard', null, token);
    assert.equal(dash1.status, 200);
    assert.equal(dash1.data.user.fullName, 'Andi Wijaya');
    const codes = dash1.data.wallets.map((w) => w.code);
    assert.deepEqual(codes, ['BCA', 'GOPAY', 'OCBC']);
    assert.equal(dash1.data.summary.totalCashBalance, 16000000);

    // 4. AI Auto-Record multi-clause: Motor service via GoPay + Stock buy BBCA via BCA
    const aiRes = await requestJson(
      baseUrl,
      'POST',
      '/api/ai/auto-record',
      {
        prompt:
          'Ganti oli motor vario dan servis cvt di ahass km 15400 bayar 185rb pakai gopay lalu nabung saham BBCA 2 lot harga 10000 pakai bca',
      },
      token
    );
    assert.equal(aiRes.status, 201);
    assert.equal(aiRes.data.committed, true);
    assert.equal(aiRes.data.count, 2);

    const [motorTx, stockTx] = aiRes.data.transactions;
    assert.equal(motorTx.txType, 'service_motor');
    assert.equal(motorTx.amount, 185000);
    assert.equal(motorTx.walletCode, 'GOPAY');
    assert.match(motorTx.txDate, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(motorTx.txTime, /^\d{2}:\d{2}:\d{2}$/);

    assert.equal(stockTx.txType, 'stock_buy');
    assert.equal(stockTx.amount, 2000000);
    assert.equal(stockTx.walletCode, 'BCA');
    assert.equal(stockTx.metadata.ticker, 'BBCA');
    assert.equal(stockTx.metadata.lots, 2);

    // 5. Verify balances updated atomically
    const dash2 = await requestJson(baseUrl, 'GET', '/api/dashboard', null, token);
    const bcaAfter = dash2.data.wallets.find((w) => w.code === 'BCA');
    const gopayAfter = dash2.data.wallets.find((w) => w.code === 'GOPAY');
    assert.equal(bcaAfter.balance, 8000000);
    assert.equal(gopayAfter.balance, 815000);
    assert.equal(dash2.data.summary.totalStockInvested, 2000000);

    // 6. Vehicle service & mobil tracking
    const carSvc = await requestJson(
      baseUrl,
      'POST',
      '/api/vehicles/services',
      {
        vehicleType: 'mobil',
        walletId: dash2.data.wallets.find((w) => w.code === 'OCBC').id,
        serviceType: 'Spooring & Ganti Oli Mobil',
        workshopName: 'Auto2000',
        odometerKm: 28000,
        partsCost: 850000,
        laborCost: 350000,
        items: ['Oli TMO', 'Filter Oli', 'Spooring'],
      },
      token
    );
    assert.equal(carSvc.status, 201);
    assert.equal(carSvc.data.transaction.txType, 'service_mobil');

    const vehiclesRes = await requestJson(baseUrl, 'GET', '/api/vehicles', null, token);
    assert.equal(vehiclesRes.status, 200);
    assert.equal(vehiclesRes.data.summary.motorTotal, 185000);
    assert.equal(vehiclesRes.data.summary.mobilTotal, 1200000);

    // 7. Transfer from BCA to GoPay
    const trfRes = await requestJson(
      baseUrl,
      'POST',
      '/api/wallets/transfer',
      {
        fromWalletId: bcaAfter.id,
        toWalletId: gopayAfter.id,
        amount: 500000,
        notes: 'Isi saldo GoPay mingguan',
      },
      token
    );
    assert.equal(trfRes.status, 201);

    const stocksAfterBuy = await requestJson(baseUrl, 'GET', '/api/stocks', null, token);
    assert.equal(stocksAfterBuy.status, 200);
    assert.equal(stocksAfterBuy.data.holdings[0].ticker, 'BBCA');
    assert.equal(stocksAfterBuy.data.holdings[0].avgBuyPrice, 10000);
    assert.equal(stocksAfterBuy.data.holdings[0].currentPrice, 10000);
    assert.equal(stocksAfterBuy.data.holdings[0].totalInvested, 2000000);

    // 8. Delete stock transaction and confirm atomic balance + holding reversal
    const delRes = await requestJson(baseUrl, 'DELETE', `/api/transactions/${stockTx.id}`, null, token);
    assert.equal(delRes.status, 200);

    const stocksAfterDel = await requestJson(baseUrl, 'GET', '/api/stocks', null, token);
    assert.equal(stocksAfterDel.data.summary.totalInvested, 0);

    // 9. Theme noir preference persistence
    const themeRes = await requestJson(baseUrl, 'PATCH', '/api/auth/profile', { preferredTheme: 'noir' }, token);
    assert.equal(themeRes.status, 200);
    assert.equal(themeRes.data.user.preferredTheme, 'noir');

    // 10. Demo login endpoint
    const demoRes = await requestJson(baseUrl, 'POST', '/api/auth/demo');
    assert.equal(demoRes.status, 200);
    assert.equal(demoRes.data.user.fullName, 'Raka Pratama');
  } finally {
    await new Promise((r) => server.close(r));
    db.close();
  }
});
