import express from 'express';
import { hydrateStockHolding, hydrateTransaction } from '../services/ledger.js';
import { shiftJakartaDays, toJakartaParts } from '../utils/datetime.js';

export function createDashboardRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const userId = req.user.id;
    const nowParts = toJakartaParts();
    const monthPrefix = nowParts.date.slice(0, 7); // YYYY-MM

    const userRow = db
      .prepare('SELECT id, full_name, email, phone, preferred_theme, ai_provider, monthly_stock_target FROM users WHERE id = ?')
      .get(userId);

    const wallets = db
      .prepare('SELECT * FROM wallets WHERE user_id = ? ORDER BY sort_order ASC, id ASC')
      .all(userId);

    const walletStatsRows = db
      .prepare(`
        SELECT wallet_id,
          SUM(CASE WHEN tx_type IN ('income', 'stock_sell', 'stock_dividend') THEN amount ELSE 0 END) AS month_inflow,
          SUM(CASE WHEN tx_type IN ('expense', 'service_motor', 'service_mobil', 'stock_buy') THEN amount ELSE 0 END) AS month_outflow
        FROM transactions
        WHERE user_id = ? AND tx_date LIKE ?
        GROUP BY wallet_id
      `)
      .all(userId, `${monthPrefix}%`);

    const walletStatsMap = new Map(walletStatsRows.map((r) => [r.wallet_id, r]));
    const enrichedWallets = wallets.map((w) => {
      const stat = walletStatsMap.get(w.id) || { month_inflow: 0, month_outflow: 0 };
      return {
        id: w.id,
        code: w.code,
        name: w.name,
        provider: w.provider,
        accountNumber: w.account_number,
        holderName: w.holder_name,
        balance: Number(w.balance || 0),
        currency: w.currency,
        cardTier: w.card_tier,
        monthlyLimit: Number(w.monthly_limit || 0),
        isPrimary: Boolean(w.is_primary),
        monthInflow: Number(stat.month_inflow || 0),
        monthOutflow: Number(stat.month_outflow || 0),
      };
    });

    const totalCashBalance = enrichedWallets.reduce((sum, w) => sum + w.balance, 0);

    const stockHoldingsRaw = db
      .prepare('SELECT * FROM stock_holdings WHERE user_id = ? ORDER BY (shares * current_price) DESC')
      .all(userId);

    const stockHoldings = stockHoldingsRaw.map(hydrateStockHolding);

    const totalStockInvested = stockHoldings.reduce((s, h) => s + h.totalInvested, 0);
    const totalStockMarketValue = stockHoldings.reduce((s, h) => s + h.marketValue, 0);
    const totalStockDividends = stockHoldings.reduce((s, h) => s + h.totalDividends, 0);
    const totalStockProfit = totalStockMarketValue - totalStockInvested;

    const monthSummary = db
      .prepare(`
        SELECT
          SUM(CASE WHEN tx_type IN ('income', 'stock_dividend') THEN amount ELSE 0 END) AS monthly_income,
          SUM(CASE WHEN tx_type = 'expense' THEN amount ELSE 0 END) AS monthly_expense,
          SUM(CASE WHEN tx_type = 'service_motor' THEN amount ELSE 0 END) AS monthly_service_motor,
          SUM(CASE WHEN tx_type = 'service_mobil' THEN amount ELSE 0 END) AS monthly_service_mobil,
          SUM(CASE WHEN tx_type = 'stock_buy' THEN amount ELSE 0 END) AS monthly_stock_saving,
          COUNT(*) AS monthly_tx_count
        FROM transactions
        WHERE user_id = ? AND tx_date LIKE ?
      `)
      .get(userId, `${monthPrefix}%`);

    const monthlyIncome = Number(monthSummary?.monthly_income || 0);
    const monthlyExpense = Number(monthSummary?.monthly_expense || 0);
    const monthlyMotorService = Number(monthSummary?.monthly_service_motor || 0);
    const monthlyMobilService = Number(monthSummary?.monthly_service_mobil || 0);
    const monthlyStockSaving = Number(monthSummary?.monthly_stock_saving || 0);
    const totalMonthlyOutflow = monthlyExpense + monthlyMotorService + monthlyMobilService;
    const savingsRate =
      monthlyIncome > 0
        ? Math.round(((monthlyIncome - totalMonthlyOutflow) / monthlyIncome) * 100)
        : 0;

    const recentRows = db
      .prepare(`
        SELECT t.*, w.name AS wallet_name, w.provider AS wallet_provider, w.code AS wallet_code,
               tw.name AS target_wallet_name, tw.provider AS target_wallet_provider
        FROM transactions t
        JOIN wallets w ON w.id = t.wallet_id
        LEFT JOIN wallets tw ON tw.id = t.target_wallet_id
        WHERE t.user_id = ?
        ORDER BY t.occurred_at DESC, t.id DESC
        LIMIT 10
      `)
      .all(userId);

    const recentTransactions = recentRows.map(hydrateTransaction);

    // 7-day trend
    const sevenDaysStart = shiftJakartaDays(-6).date;
    const dailyRows = db
      .prepare(`
        SELECT tx_date,
          SUM(CASE WHEN tx_type IN ('income', 'stock_dividend', 'stock_sell') THEN amount ELSE 0 END) AS inflow,
          SUM(CASE WHEN tx_type IN ('expense', 'service_motor', 'service_mobil') THEN amount ELSE 0 END) AS outflow,
          SUM(CASE WHEN tx_type = 'stock_buy' THEN amount ELSE 0 END) AS stock_buy
        FROM transactions
        WHERE user_id = ? AND tx_date >= ?
        GROUP BY tx_date
        ORDER BY tx_date ASC
      `)
      .all(userId, sevenDaysStart);
    const dailyMap = new Map(dailyRows.map((r) => [r.tx_date, r]));
    const dailySeries = [];
    for (let i = -6; i <= 0; i++) {
      const d = shiftJakartaDays(i).date;
      const row = dailyMap.get(d);
      dailySeries.push({
        date: d,
        label: d.slice(5),
        inflow: Number(row?.inflow || 0),
        outflow: Number(row?.outflow || 0),
        stockBuy: Number(row?.stock_buy || 0),
      });
    }

    const categoryRows = db
      .prepare(`
        SELECT category, SUM(amount) AS total
        FROM transactions
        WHERE user_id = ? AND tx_date LIKE ? AND tx_type IN ('expense', 'service_motor', 'service_mobil', 'stock_buy')
        GROUP BY category
        ORDER BY total DESC
        LIMIT 6
      `)
      .all(userId, `${monthPrefix}%`);

    const vehicles = db
      .prepare('SELECT * FROM vehicles WHERE user_id = ? ORDER BY type ASC, id ASC')
      .all(userId);

    const budgetsRaw = db
      .prepare('SELECT * FROM budgets WHERE user_id = ? ORDER BY id ASC')
      .all(userId);

    const spentByCategoryRows = db
      .prepare(`
        SELECT category, SUM(amount) AS spent
        FROM transactions
        WHERE user_id = ? AND tx_date LIKE ? AND tx_type IN ('expense', 'service_motor', 'service_mobil', 'stock_buy')
        GROUP BY category
      `)
      .all(userId, `${monthPrefix}%`);
    const spentMap = new Map(spentByCategoryRows.map((r) => [r.category, Number(r.spent || 0)]));

    const budgets = budgetsRaw.map((b) => {
      const spent = spentMap.get(b.category) || 0;
      const pct = b.monthly_limit > 0 ? Math.round((spent / b.monthly_limit) * 100) : 0;
      return {
        id: b.id,
        category: b.category,
        monthlyLimit: b.monthly_limit,
        spent,
        percent: pct,
        alertThreshold: b.alert_threshold,
        colorToken: b.color_token,
      };
    });

    const goals = db
      .prepare('SELECT * FROM savings_goals WHERE user_id = ? ORDER BY id ASC')
      .all(userId);

    return res.json({
      user: {
        id: userRow.id,
        fullName: userRow.full_name,
        email: userRow.email,
        preferredTheme: userRow.preferred_theme,
        monthlyStockTarget: Number(userRow.monthly_stock_target || 3000000),
      },
      serverTime: nowParts,
      wallets: enrichedWallets,
      summary: {
        totalCashBalance,
        totalStockInvested,
        totalStockMarketValue,
        totalStockDividends,
        totalStockProfit,
        totalStockProfitPercent:
          totalStockInvested > 0 ? Number(((totalStockProfit / totalStockInvested) * 100).toFixed(2)) : 0,
        netWorth: totalCashBalance + totalStockMarketValue,
        monthlyIncome,
        monthlyExpense,
        monthlyMotorService,
        monthlyMobilService,
        monthlyStockSaving,
        totalMonthlyOutflow,
        savingsRate,
        monthlyTxCount: Number(monthSummary?.monthly_tx_count || 0),
      },
      stockHoldings,
      recentTransactions,
      dailySeries,
      categoryBreakdown: categoryRows.map((r) => ({ category: r.category, total: Number(r.total || 0) })),
      vehicles,
      budgets,
      goals,
    });
  });

  return router;
}
