import type { ReactNode } from 'react';
import {
  ArrowLeftRight,
  CandlestickChart,
  LayoutDashboard,
  Moon,
  Plus,
  Sun,
  Wallet,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useDisplayCurrency } from '../../context/CurrencyContext';
import styles from './AppShell.module.css';

export type AppTab = 'dashboard' | 'accounts' | 'transactions' | 'investments';

interface AppShellProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  onQuickTransaction: () => void;
  dbMode: 'mongodb' | 'memory-fallback' | 'loading';
  fxMep?: number;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
  { id: 'accounts', label: 'Carteras', icon: Wallet },
  { id: 'transactions', label: 'Secciones', icon: ArrowLeftRight },
  { id: 'investments', label: 'Inversiones', icon: CandlestickChart },
];

const TITLES: Record<AppTab, string> = {
  dashboard: 'Panel Principal',
  accounts: 'Cuentas, Billeteras y Tarjetas',
  transactions: 'Secciones y Carpetas de Gastos',
  investments: 'Portafolio & Mercado en Vivo',
};

export function AppShell({
  activeTab,
  onTabChange,
  onQuickTransaction,
  dbMode,
  fxMep,
  children,
}: AppShellProps) {
  const { theme, toggleTheme } = useTheme();
  const { displayCurrency, setDisplayCurrency } = useDisplayCurrency();

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div>
          <div className={styles.brandRow}>
            <div className={styles.brandMark}>M$</div>
            <div>
              <h1 className={styles.brandTitle}>MayCash</h1>
              <p className={styles.brandSub}>Personal Fintech • Sin Ads</p>
            </div>
          </div>

          <nav className={styles.navList} aria-label="Navegación principal">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className={styles.sidebarFooter}>
          {fxMep ? (
            <div className={styles.statusPill}>
              <span>Dólar MEP ref.:</span>
              <strong className="tabular">$ {fxMep.toLocaleString('es-AR')}</strong>
            </div>
          ) : null}
          <div className={styles.statusPill}>
            <span
              className={`${styles.statusDot} ${
                dbMode !== 'mongodb' ? styles.statusDotFallback : ''
              }`}
            />
            <span>
              {dbMode === 'mongodb'
                ? 'MongoDB Atlas activo'
                : dbMode === 'memory-fallback'
                  ? 'Modo local (sin URI Atlas)'
                  : 'Conectando API...'}
            </span>
          </div>
        </div>
      </aside>

      <div className={styles.mainArea}>
        <header className={styles.topbar}>
          <h2 className={styles.pageHeading}>{TITLES[activeTab]}</h2>

          <div className={styles.topbarActions}>
            <div className={styles.currencySwitch} role="group" aria-label="Moneda base">
              <button
                type="button"
                className={`${styles.currencyBtn} ${
                  displayCurrency === 'USD' ? styles.currencyBtnActive : ''
                }`}
                onClick={() => setDisplayCurrency('USD')}
              >
                USD
              </button>
              <button
                type="button"
                className={`${styles.currencyBtn} ${
                  displayCurrency === 'ARS' ? styles.currencyBtnActive : ''
                }`}
                onClick={() => setDisplayCurrency('ARS')}
              >
                ARS
              </button>
            </div>

            <button
              type="button"
              className={styles.iconBtn}
              onClick={toggleTheme}
              title="Cambiar tema"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
            </button>

            <button type="button" className={styles.primaryBtn} onClick={onQuickTransaction}>
              <Plus size={16} />
              <span>Anotar movimiento</span>
            </button>
          </div>
        </header>

        <main className={styles.content}>{children}</main>
      </div>

      <nav className={styles.mobileNav} aria-label="Navegación móvil">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`${styles.mobileNavBtn} ${
                isActive ? styles.mobileNavBtnActive : ''
              }`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
