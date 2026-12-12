export type ThemeMode = 'light' | 'dark';

export type CurrencyCode = 'ARS' | 'USD';

export type AccountType =
  | 'cash'
  | 'bank'
  | 'ewallet'
  | 'credit_card'
  | 'brokerage';

export type TransactionType =
  | 'income'
  | 'expense'
  | 'transfer_out'
  | 'transfer_in'
  | 'card_payment';

export type CategoryKind = 'income' | 'expense' | 'both';

export type AssetType = 'stock' | 'etf' | 'cedear' | 'bond' | 'crypto';

export type TradeSide = 'buy' | 'sell';

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface Account extends BaseEntity {
  name: string;
  type: AccountType;
  institution?: string;
  currency: CurrencyCode;
  /**
   * Para cash/bank/ewallet/brokerage representa dinero disponible.
   * Para credit_card representa el consumo/deuda acumulada del mes.
   */
  balance: number;
  color?: string;
  active: boolean;
}

export type CreateAccountDto = Pick<
  Account,
  'name' | 'type' | 'currency' | 'balance'
> & {
  institution?: string;
  color?: string;
};

export type UpdateAccountDto = Partial<
  Pick<Account, 'name' | 'type' | 'institution' | 'currency' | 'balance' | 'color' | 'active'>
>;

export interface Category extends BaseEntity {
  name: string;
  description?: string;
  kind: CategoryKind;
  icon: string;
  color: string;
  active: boolean;
}

export type CreateCategoryDto = Pick<Category, 'name' | 'kind' | 'icon' | 'color'> & {
  description?: string;
};

export type UpdateCategoryDto = Partial<
  Pick<Category, 'name' | 'description' | 'kind' | 'icon' | 'color' | 'active'>
>;

export interface CategorySectionSummary {
  category: Category;
  itemCount: number;
  totalByCurrency: Record<CurrencyCode, number>;
  totalInDisplay: number;
  displayCurrency: CurrencyCode;
  lastDate?: string;
}

export interface Transaction extends BaseEntity {
  accountId: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  title: string;
  category: string;
  categoryId?: string;
  note?: string;
  date: string;
  transferGroupId?: string;
  counterpartyAccountId?: string;
  fxRateApplied?: number;
}

export type CreateTransactionDto = {
  accountId: string;
  type: 'income' | 'expense';
  amount: number;
  title?: string;
  category: string;
  categoryId?: string;
  note?: string;
  date: string;
};

export type UpdateTransactionDto = Partial<CreateTransactionDto>;

export interface CreateTransferDto {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  targetAmount?: number;
  fxRateApplied?: number;
  note?: string;
  date: string;
}

export interface PayCardDto {
  cardAccountId: string;
  fromAccountId: string;
  amount: number;
  fxRateApplied?: number;
  note?: string;
  date: string;
}

export interface InvestmentTrade extends BaseEntity {
  accountId: string;
  symbol: string;
  tvSymbol: string;
  name: string;
  assetType: AssetType;
  side: TradeSide;
  quantity: number;
  unitPrice: number;
  currency: CurrencyCode;
  fees: number;
  date: string;
  note?: string;
  deductFromAccount?: boolean;
}

export type CreateInvestmentTradeDto = Omit<
  InvestmentTrade,
  'id' | 'createdAt' | 'updatedAt'
>;

export interface PricePoint {
  date: string;
  price: number;
}

export interface InvestmentPosition {
  symbol: string;
  tvSymbol: string;
  name: string;
  assetType: AssetType;
  accountId: string;
  accountName: string;
  currency: CurrencyCode;
  quantity: number;
  avgBuyPrice: number;
  costBasis: number;
  currentPrice: number;
  marketValue: number;
  marketValueUsd: number;
  costBasisUsd: number;
  unrealizedPnL: number;
  unrealizedPnLUsd: number;
  unrealizedPnLPercent: number;
  dayChangePercent: number;
  quoteSource: string;
  history: PricePoint[];
}

export interface MarketSearchResult {
  symbol: string;
  tvSymbol: string;
  name: string;
  exchange: string;
  assetType: AssetType;
  currency: CurrencyCode;
}

export interface MarketQuote {
  symbol: string;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  currency: CurrencyCode;
  updatedAt: string;
  source: string;
}

export interface FxRates {
  mep: number;
  ccl: number;
  oficial: number;
  updatedAt: string;
  source: string;
}

export interface DashboardSummary {
  displayCurrency: CurrencyCode;
  fxRateUsed: number;
  liquidBalanceTotal: number;
  liquidByCurrency: Record<CurrencyCode, number>;
  creditCardDebtTotal: number;
  creditCardDebtByCurrency: Record<CurrencyCode, number>;
  portfolioValueTotal: number;
  portfolioValueUsd: number;
  portfolioCostUsd: number;
  portfolioPnLUsd: number;
  portfolioPnLPercent: number;
  netWorthTotal: number;
}

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface HealthStatus {
  status: 'ok';
  timestamp: string;
  uptimeSeconds: number;
  environment: string;
  database: 'mongodb' | 'memory-fallback';
}
