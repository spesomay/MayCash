import {
  CandlestickChart,
  CreditCard,
  Landmark,
  Wallet,
} from 'lucide-react';
import type {
  Account,
  CategorySectionSummary,
  DashboardSummary,
  InvestmentPosition,
  Transaction,
} from '@maycash/shared';
import { KpiCard } from '../components/ui/KpiCard';
import type { AppTab } from '../components/layout/AppShell';
import {
  accountTypeLabel,
  formatMoney,
  formatNominal,
  formatPercent,
  formatSignedMoney,
} from '../utils/format';
import styles from './DashboardPage.module.css';

interface DashboardPageProps {
  summary: DashboardSummary | null;
  accounts: Account[];
  sections: CategorySectionSummary[];
  transactions: Transaction[];
  positions: InvestmentPosition[];
  onNavigate: (tab: AppTab) => void;
  onOpenSection: (categoryId: string) => void;
}

export function DashboardPage({
  summary,
  accounts,
  sections,
  transactions,
  positions,
  onNavigate,
  onOpenSection,
}: DashboardPageProps) {
  const accountMap = new Map(accounts.map((a) => [a.id, a]));
  const currency = summary?.displayCurrency ?? 'USD';

  return (
    <div className={styles.page}>
      <section className={styles.kpiGrid} aria-label="Indicadores principales">
        <KpiCard
          label="Saldo líquido total"
          value={summary ? formatMoney(summary.liquidBalanceTotal, currency) : '—'}
          subtext={
            summary
              ? `ARS ${formatMoney(summary.liquidByCurrency.ARS, 'ARS')} · USD ${formatMoney(
                  summary.liquidByCurrency.USD,
                  'USD'
                )}`
              : undefined
          }
          icon={<Wallet size={16} />}
        />

        <KpiCard
          label="Deuda tarjeta del mes"
          value={summary ? formatMoney(summary.creditCardDebtTotal, currency) : '—'}
          subtext={
            summary && summary.creditCardDebtByCurrency.ARS > 0
              ? `Consumo ARS ${formatMoney(summary.creditCardDebtByCurrency.ARS, 'ARS')}`
              : 'Sin saldo pendiente'
          }
          tone={summary && summary.creditCardDebtTotal > 0 ? 'negative' : 'default'}
          icon={<CreditCard size={16} />}
        />

        <KpiCard
          label="Portafolio de inversiones"
          value={summary ? formatMoney(summary.portfolioValueTotal, currency) : '—'}
          subtext={
            summary
              ? `Rendimiento total: ${formatSignedMoney(summary.portfolioPnLUsd, 'USD')} (${formatPercent(
                  summary.portfolioPnLPercent
                )})`
              : undefined
          }
          tone={
            summary && summary.portfolioPnLUsd >= 0 ? 'positive' : 'negative'
          }
          icon={<CandlestickChart size={16} />}
        />

        <KpiCard
          label="Patrimonio Neto"
          value={summary ? formatMoney(summary.netWorthTotal, currency) : '—'}
          subtext={
            summary ? `Consolidado en ${currency} (MEP $${summary.fxRateUsed})` : undefined
          }
          highlight
          icon={<Landmark size={16} />}
        />
      </section>

      <section className={styles.twoCol}>
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>Carteras y Tarjetas</h3>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => onNavigate('accounts')}
            >
              Administrar →
            </button>
          </div>

          <div className={styles.walletList}>
            {accounts.map((acc) => (
              <div key={acc.id} className={styles.walletRow}>
                <div className={styles.walletMeta}>
                  <span className={styles.walletName}>{acc.name}</span>
                  <span className={styles.walletType}>
                    {accountTypeLabel(acc.type)} · {acc.currency}
                  </span>
                </div>
                <span
                  className={`${styles.walletBalance} tabular ${
                    acc.type === 'credit_card' && acc.balance > 0
                      ? styles.negative
                      : ''
                  }`}
                >
                  {acc.type === 'credit_card' && acc.balance > 0 ? '-' : ''}
                  {formatMoney(acc.balance, acc.currency)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>Últimos movimientos</h3>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => onNavigate('transactions')}
            >
              Ver todos →
            </button>
          </div>

          {transactions.length === 0 ? (
            <p className={styles.emptyText}>Todavía no hay movimientos anotados.</p>
          ) : (
            <div className={styles.txList}>
              {transactions.slice(0, 6).map((tx) => {
                const acc = accountMap.get(tx.accountId);
                const isPositive = tx.type === 'income' || tx.type === 'transfer_in';
                return (
                  <div key={tx.id} className={styles.txRow}>
                    <div>
                      <div className={styles.txTitle}>{tx.title}</div>
                      <div className={styles.txSub}>
                        {tx.category} · {acc?.name ?? 'Cuenta'} · {tx.date}
                      </div>
                    </div>
                    <span
                      className={`tabular ${
                        isPositive ? styles.positive : styles.negative
                      }`}
                    >
                      {isPositive ? '+' : '-'}
                      {formatMoney(tx.amount, tx.currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Secciones de Gastos e Ingresos</h3>
          <button
            type="button"
            className={styles.linkBtn}
            onClick={() => onNavigate('transactions')}
          >
            Abrir carpetas →
          </button>
        </div>
        <div className={styles.sectionChips}>
          {sections
            .filter((s) => s.category.kind !== 'income')
            .slice(0, 6)
            .map((sec) => (
              <button
                key={sec.category.id}
                type="button"
                className={styles.sectionChipBtn}
                onClick={() => onOpenSection(sec.category.id)}
              >
                <span className={styles.sectionChipName}>{sec.category.name}</span>
                <span className={`${styles.sectionChipSub} tabular`}>
                  {formatMoney(sec.totalInDisplay, sec.displayCurrency)} · {sec.itemCount} ítems
                </span>
              </button>
            ))}
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Activos en Portafolio ({positions.length})</h3>
          <button
            type="button"
            className={styles.linkBtn}
            onClick={() => onNavigate('investments')}
          >
            Abrir Tracker &amp; TradingView →
          </button>
        </div>
        {positions.length === 0 ? (
          <p className={styles.emptyText}>
            No tienes posiciones abiertas. Agrega tu primer ticker en Inversiones.
          </p>
        ) : (
          <div className={styles.walletList}>
            {positions.slice(0, 4).map((pos) => (
              <div key={`${pos.accountId}-${pos.symbol}`} className={styles.walletRow}>
                <div className={styles.walletMeta}>
                  <span className={styles.walletName}>
                    {pos.symbol} · {pos.name}
                  </span>
                  <span className={styles.walletType}>
                    {formatNominal(pos.quantity)} nominales · {pos.accountName}
                  </span>
                </div>
                <div className={styles.walletMeta}>
                  <span className={`${styles.walletBalance} tabular`}>
                    {formatMoney(pos.marketValueUsd, 'USD')}
                  </span>
                  <span
                    className={`${styles.txSub} tabular ${
                      pos.unrealizedPnLUsd >= 0 ? styles.positive : styles.negative
                    }`}
                  >
                    Rendimiento: {formatSignedMoney(pos.unrealizedPnLUsd, 'USD')} (
                    {formatPercent(pos.unrealizedPnLPercent)})
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
