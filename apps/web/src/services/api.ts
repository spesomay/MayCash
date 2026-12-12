import type {
  Account,
  ApiResponse,
  Category,
  CategorySectionSummary,
  CreateAccountDto,
  CreateCategoryDto,
  CreateInvestmentTradeDto,
  CreateTransactionDto,
  CreateTransferDto,
  CurrencyCode,
  DashboardSummary,
  FxRates,
  HealthStatus,
  InvestmentPosition,
  InvestmentTrade,
  MarketQuote,
  MarketSearchResult,
  PayCardDto,
  Transaction,
  UpdateCategoryDto,
} from '@maycash/shared';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !payload.ok || payload.data === undefined) {
    throw new Error(payload.error ?? `Error HTTP ${response.status}`);
  }
  return payload.data;
}

export const api = {
  getHealth: () => request<HealthStatus>('/health'),

  getDashboard: (displayCurrency: CurrencyCode) =>
    request<DashboardSummary>(`/api/dashboard?displayCurrency=${displayCurrency}`),

  // Cuentas / Carteras
  getAccounts: () => request<Account[]>('/api/accounts'),
  createAccount: (dto: CreateAccountDto) =>
    request<Account>('/api/accounts', { method: 'POST', body: JSON.stringify(dto) }),
  deleteAccount: (id: string) =>
    request<{ deleted: true }>(`/api/accounts/${id}`, { method: 'DELETE' }),

  // Transferencias y Pago de Tarjeta
  createTransfer: (dto: CreateTransferDto) =>
    request<{ transactions: Transaction[] }>('/api/transfers', {
      method: 'POST',
      body: JSON.stringify(dto),
    }),
  payCreditCard: (dto: PayCardDto) =>
    request<{ transactions: Transaction[] }>('/api/credit-cards/pay', {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  // Categorías / Secciones
  getCategories: () => request<Category[]>('/api/categories'),
  getCategorySections: (displayCurrency: CurrencyCode) =>
    request<CategorySectionSummary[]>(
      `/api/categories/sections?displayCurrency=${displayCurrency}`
    ),
  createCategory: (dto: CreateCategoryDto) =>
    request<Category>('/api/categories', { method: 'POST', body: JSON.stringify(dto) }),
  updateCategory: (id: string, dto: UpdateCategoryDto) =>
    request<Category>(`/api/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }),
  deleteCategory: (id: string) =>
    request<{ deleted: true }>(`/api/categories/${id}`, { method: 'DELETE' }),

  // Movimientos
  getTransactions: () => request<Transaction[]>('/api/transactions'),
  createTransaction: (dto: CreateTransactionDto) =>
    request<Transaction>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(dto),
    }),
  deleteTransaction: (id: string) =>
    request<{ deleted: true }>(`/api/transactions/${id}`, { method: 'DELETE' }),

  // Inversiones y Mercado
  getPortfolio: () => request<InvestmentPosition[]>('/api/investments/portfolio'),
  getInvestmentTrades: () => request<InvestmentTrade[]>('/api/investments/trades'),
  createInvestmentTrade: (dto: CreateInvestmentTradeDto) =>
    request<InvestmentTrade>('/api/investments/trades', {
      method: 'POST',
      body: JSON.stringify(dto),
    }),
  deleteInvestmentTrade: (id: string) =>
    request<{ deleted: true }>(`/api/investments/trades/${id}`, { method: 'DELETE' }),

  searchMarket: (q: string) =>
    request<MarketSearchResult[]>(`/api/market/search?q=${encodeURIComponent(q)}`),
  getMarketQuotes: (symbols: string[]) =>
    request<Record<string, MarketQuote>>(
      `/api/market/quotes?symbols=${encodeURIComponent(symbols.join(','))}`
    ),
  getFxRates: () => request<FxRates>('/api/market/fx'),
};
