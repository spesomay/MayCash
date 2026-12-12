import { useCallback, useEffect, useState } from 'react';
import type {
  Account,
  Category,
  CategorySectionSummary,
  CreateAccountDto,
  CreateCategoryDto,
  CreateInvestmentTradeDto,
  CreateTransactionDto,
  CreateTransferDto,
  DashboardSummary,
  InvestmentPosition,
  InvestmentTrade,
  PayCardDto,
  Transaction,
  UpdateCategoryDto,
} from '@maycash/shared';
import { api } from './services/api';
import { ThemeProvider } from './context/ThemeContext';
import { CurrencyProvider, useDisplayCurrency } from './context/CurrencyContext';
import { AppShell, type AppTab } from './components/layout/AppShell';
import { QuickTransactionModal } from './components/transactions/QuickTransactionModal';
import { DashboardPage } from './pages/DashboardPage';
import { AccountsPage } from './pages/AccountsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { InvestmentsPage } from './pages/InvestmentsPage';
import styles from './App.module.css';

function MayCashApp() {
  const { displayCurrency } = useDisplayCurrency();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [quickTxOpen, setQuickTxOpen] = useState(false);

  const [dbMode, setDbMode] = useState<'mongodb' | 'memory-fallback' | 'loading'>('loading');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sections, setSections] = useState<CategorySectionSummary[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [positions, setPositions] = useState<InvestmentPosition[]>([]);
  const [trades, setTrades] = useState<InvestmentTrade[]>([]);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setErrorBanner(null);
      const [health, dash, accs, cats, secs, txs, port, trs] = await Promise.all([
        api.getHealth(),
        api.getDashboard(displayCurrency),
        api.getAccounts(),
        api.getCategories(),
        api.getCategorySections(displayCurrency),
        api.getTransactions(),
        api.getPortfolio(),
        api.getInvestmentTrades(),
      ]);
      setDbMode(health.database);
      setSummary(dash);
      setAccounts(accs);
      setCategories(cats);
      setSections(secs);
      setTransactions(txs);
      setPositions(port);
      setTrades(trs);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? `No se pudo conectar con la API de MayCash (${err.message}).`
          : 'Error conectando con el servidor.'
      );
    }
  }, [displayCurrency]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateTransaction = async (dto: CreateTransactionDto) => {
    await api.createTransaction(dto);
    await loadAll();
  };

  const handleDeleteTransaction = async (id: string) => {
    await api.deleteTransaction(id);
    await loadAll();
  };

  const handleCreateAccount = async (dto: CreateAccountDto) => {
    await api.createAccount(dto);
    await loadAll();
  };

  const handleDeleteAccount = async (id: string) => {
    await api.deleteAccount(id);
    await loadAll();
  };

  const handleTransfer = async (dto: CreateTransferDto) => {
    await api.createTransfer(dto);
    await loadAll();
  };

  const handlePayCard = async (dto: PayCardDto) => {
    await api.payCreditCard(dto);
    await loadAll();
  };

  const handleCreateCategory = async (dto: CreateCategoryDto) => {
    await api.createCategory(dto);
    await loadAll();
  };

  const handleUpdateCategory = async (id: string, dto: UpdateCategoryDto) => {
    await api.updateCategory(id, dto);
    await loadAll();
  };

  const handleDeleteCategory = async (id: string) => {
    await api.deleteCategory(id);
    await loadAll();
  };

  const handleCreateTrade = async (dto: CreateInvestmentTradeDto) => {
    await api.createInvestmentTrade(dto);
    await loadAll();
  };

  const handleDeleteTrade = async (id: string) => {
    await api.deleteInvestmentTrade(id);
    await loadAll();
  };

  const handleOpenSection = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setActiveTab('transactions');
  };

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={(tab) => {
        if (tab !== 'transactions') {
          setSelectedCategoryId(null);
        }
        setActiveTab(tab);
      }}
      onQuickTransaction={() => setQuickTxOpen(true)}
      dbMode={dbMode}
      fxMep={summary?.fxRateUsed}
    >
      {errorBanner ? (
        <div className={styles.bannerError}>
          <span>{errorBanner}</span>
          <button type="button" className={styles.retryBtn} onClick={() => void loadAll()}>
            Reintentar
          </button>
        </div>
      ) : null}

      {activeTab === 'dashboard' ? (
        <DashboardPage
          summary={summary}
          accounts={accounts}
          sections={sections}
          transactions={transactions}
          positions={positions}
          onNavigate={setActiveTab}
          onOpenSection={handleOpenSection}
        />
      ) : null}

      {activeTab === 'accounts' ? (
        <AccountsPage
          accounts={accounts}
          fxMep={summary?.fxRateUsed ?? 1180}
          onCreateAccount={handleCreateAccount}
          onDeleteAccount={handleDeleteAccount}
          onTransfer={handleTransfer}
          onPayCard={handlePayCard}
        />
      ) : null}

      {activeTab === 'transactions' ? (
        <TransactionsPage
          accounts={accounts}
          sections={sections}
          transactions={transactions}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          onOpenQuickTransaction={() => setQuickTxOpen(true)}
          onCreateTransaction={handleCreateTransaction}
          onDeleteTransaction={handleDeleteTransaction}
          onCreateCategory={handleCreateCategory}
          onUpdateCategory={handleUpdateCategory}
          onDeleteCategory={handleDeleteCategory}
        />
      ) : null}

      {activeTab === 'investments' ? (
        <InvestmentsPage
          accounts={accounts}
          positions={positions}
          trades={trades}
          onCreateTrade={handleCreateTrade}
          onDeleteTrade={handleDeleteTrade}
          onRefreshMarket={loadAll}
        />
      ) : null}

      <QuickTransactionModal
        open={quickTxOpen}
        accounts={accounts}
        categories={categories}
        onClose={() => setQuickTxOpen(false)}
        onSubmit={handleCreateTransaction}
      />
    </AppShell>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <CurrencyProvider>
        <MayCashApp />
      </CurrencyProvider>
    </ThemeProvider>
  );
}
