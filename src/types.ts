export type ThemeMode = 'light' | 'dark' | 'noir';

export type TxType =
  | 'income'
  | 'expense'
  | 'service_motor'
  | 'service_mobil'
  | 'stock_buy'
  | 'stock_sell'
  | 'stock_dividend'
  | 'transfer';

export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  preferredTheme: ThemeMode;
  aiProvider?: string;
  hasAiKey?: boolean;
  monthlyStockTarget: number;
  createdAt?: string;
}

export interface WalletCard {
  id: number;
  code: string;
  name: string;
  provider: 'bca' | 'gopay' | 'ocbc' | string;
  accountNumber: string;
  holderName: string;
  balance: number;
  currency: string;
  cardTier: string;
  monthlyLimit: number;
  isPrimary: boolean;
  monthInflow?: number;
  monthOutflow?: number;
}

export interface TransactionRecord {
  id: number;
  trxCode: string;
  walletId: number;
  walletName: string;
  walletProvider: string;
  walletCode: string;
  targetWalletId?: number | null;
  targetWalletName?: string | null;
  targetWalletProvider?: string | null;
  txType: TxType;
  category: string;
  subCategory: string;
  title: string;
  merchantOrSource: string;
  amount: number;
  feeAmount: number;
  occurredAt: string;
  txDate: string;
  txTime: string;
  recordedVia: 'manual' | 'ai_auto' | 'transfer';
  aiPrompt?: string;
  aiConfidence?: number;
  notes: string;
  metadata: Record<string, any>;
  createdAt: string;
}

export interface StockHolding {
  id: number;
  ticker: string;
  companyName: string;
  sector: string;
  market: string;
  lots: number;
  shares: number;
  avgBuyPrice: number;
  currentPrice: number;
  totalInvested: number;
  totalDividends: number;
  marketValue: number;
  unrealizedProfit: number;
  profitPercent: number;
  updatedAt: string;
}

export interface StockTransactionItem {
  id: number;
  holding_id: number;
  transaction_id: number;
  wallet_id: number;
  wallet_name: string;
  wallet_provider: string;
  trx_code: string;
  tx_date: string;
  tx_time: string;
  action: 'BUY' | 'SELL' | 'DIVIDEND';
  ticker: string;
  lots: number;
  shares: number;
  price_per_share: number;
  gross_amount: number;
  broker_fee: number;
  net_amount: number;
  executed_at: string;
  notes: string;
}

export interface VehicleItem {
  id: number;
  type: 'motor' | 'mobil';
  name: string;
  brand: string;
  plate_number: string;
  year: number;
  current_odometer: number;
  next_service_odometer: number;
  next_service_date: string;
  notes: string;
}

export interface VehicleServiceRecord {
  id: number;
  vehicle_id: number | null;
  transaction_id: number | null;
  wallet_id: number;
  wallet_name: string;
  wallet_provider: string;
  trx_code: string;
  tx_date: string;
  tx_time: string;
  vehicle_type: 'motor' | 'mobil';
  vehicle_label: string;
  service_type: string;
  workshop_name: string;
  odometer_km: number;
  next_service_km: number;
  next_service_date: string;
  parts_cost: number;
  labor_cost: number;
  total_cost: number;
  items: string[];
  notes: string;
  serviced_at: string;
}

export interface BudgetItem {
  id: number;
  category: string;
  monthlyLimit: number;
  spent: number;
  percent: number;
  alertThreshold: number;
  colorToken: string;
}

export interface SavingsGoal {
  id: number;
  title: string;
  category: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
  linked_wallet_id: number | null;
  wallet_name?: string;
}

export interface DashboardPayload {
  user: UserProfile;
  serverTime: { iso: string; date: string; time: string };
  wallets: WalletCard[];
  summary: {
    totalCashBalance: number;
    totalStockInvested: number;
    totalStockMarketValue: number;
    totalStockDividends: number;
    totalStockProfit: number;
    totalStockProfitPercent: number;
    netWorth: number;
    monthlyIncome: number;
    monthlyExpense: number;
    monthlyMotorService: number;
    monthlyMobilService: number;
    monthlyStockSaving: number;
    totalMonthlyOutflow: number;
    savingsRate: number;
    monthlyTxCount: number;
  };
  stockHoldings: StockHolding[];
  recentTransactions: TransactionRecord[];
  dailySeries: { date: string; label: string; inflow: number; outflow: number; stockBuy: number }[];
  categoryBreakdown: { category: string; total: number }[];
  vehicles: VehicleItem[];
  budgets: BudgetItem[];
  goals: SavingsGoal[];
}
