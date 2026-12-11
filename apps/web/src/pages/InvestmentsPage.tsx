import { useEffect, useState, type FormEvent } from 'react';
import {
  CandlestickChart,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type {
  Account,
  AssetType,
  CreateInvestmentTradeDto,
  CurrencyCode,
  InvestmentPosition,
  InvestmentTrade,
  MarketQuote,
  MarketSearchResult,
  TradeSide,
} from '@maycash/shared';
import { api } from '../services/api';
import { KpiCard } from '../components/ui/KpiCard';
import { Modal } from '../components/ui/Modal';
import { TradingViewWidget } from '../components/investments/TradingViewWidget';
import {
  formatMoney,
  formatPercent,
  formatSignedMoney,
  todayIsoDate,
} from '../utils/format';
import formStyles from '../styles/forms.module.css';
import styles from './InvestmentsPage.module.css';

interface InvestmentsPageProps {
  accounts: Account[];
  positions: InvestmentPosition[];
  trades: InvestmentTrade[];
  onCreateTrade: (dto: CreateInvestmentTradeDto) => Promise<void>;
  onDeleteTrade: (id: string) => Promise<void>;
  onRefreshMarket: () => Promise<void>;
}

export function InvestmentsPage({
  accounts,
  positions,
  trades,
  onCreateTrade,
  onDeleteTrade,
  onRefreshMarket,
}: InvestmentsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MarketSearchResult[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [selectedSymbol, setSelectedSymbol] = useState<string>('SPY');
  const [selectedTvSymbol, setSelectedTvSymbol] = useState<string>('AMEX:SPY');
  const [selectedName, setSelectedName] = useState<string>('SPDR S&P 500 ETF Trust');
  const [selectedQuote, setSelectedQuote] = useState<MarketQuote | null>(null);

  const [tradeModalOpen, setTradeModalOpen] = useState(false);
  const [tradeAccountId, setTradeAccountId] = useState('');
  const [tradeSide, setTradeSide] = useState<TradeSide>('buy');
  const [tradeSymbol, setTradeSymbol] = useState('SPY');
  const [tradeTvSymbol, setTradeTvSymbol] = useState('AMEX:SPY');
  const [tradeName, setTradeName] = useState('SPDR S&P 500 ETF Trust');
  const [tradeAssetType, setTradeAssetType] = useState<AssetType>('etf');
  const [tradeCurrency, setTradeCurrency] = useState<CurrencyCode>('USD');
  const [tradeQty, setTradeQty] = useState('');
  const [tradePrice, setTradePrice] = useState('');
  const [tradeFees, setTradeFees] = useState('0');
  const [tradeDate, setTradeDate] = useState(todayIsoDate());
  const [tradeNote, setTradeNote] = useState('');
  const [deductCash, setDeductCash] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const brokerageAccounts = accounts.filter((a) => a.type === 'brokerage');
  const fallbackAccounts = brokerageAccounts.length > 0 ? brokerageAccounts : accounts;

  useEffect(() => {
    if (!tradeAccountId && fallbackAccounts.length > 0) {
      setTradeAccountId(fallbackAccounts[0].id);
    }
  }, [fallbackAccounts, tradeAccountId]);

  useEffect(() => {
    if (positions.length > 0 && selectedSymbol === 'SPY') {
      setSelectedSymbol(positions[0].symbol);
      setSelectedTvSymbol(positions[0].tvSymbol);
      setSelectedName(positions[0].name);
    }
  }, [positions]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const results = await api.searchMarket(searchQuery);
        if (active) setSearchResults(results);
      } catch {
        // ignore search errors while typing
      }
    }, 240);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    if (!selectedSymbol) return;
    void api
      .getMarketQuotes([selectedSymbol])
      .then((quotes) => {
        if (active) setSelectedQuote(quotes[selectedSymbol] ?? null);
      })
      .catch(() => {
        if (active) setSelectedQuote(null);
      });
    return () => {
      active = false;
    };
  }, [selectedSymbol]);

  const totalValueUsd = positions.reduce((sum, p) => sum + p.marketValueUsd, 0);
  const totalCostUsd = positions.reduce((sum, p) => sum + p.costBasisUsd, 0);
  const totalPnLUsd = totalValueUsd - totalCostUsd;
  const totalPnLPercent = totalCostUsd > 0 ? (totalPnLUsd / totalCostUsd) * 100 : 0;

  const handleSelectMarketAsset = (asset: MarketSearchResult) => {
    setSelectedSymbol(asset.symbol);
    setSelectedTvSymbol(asset.tvSymbol);
    setSelectedName(asset.name);

    setTradeSymbol(asset.symbol);
    setTradeTvSymbol(asset.tvSymbol);
    setTradeName(asset.name);
    setTradeAssetType(asset.assetType);
    setTradeCurrency(asset.currency);
    setDropdownOpen(false);
    setSearchQuery('');
  };

  const openTradeModalForSelected = async () => {
    setError(null);
    setTradeSymbol(selectedSymbol);
    setTradeTvSymbol(selectedTvSymbol);
    setTradeName(selectedName);
    if (selectedQuote) {
      setTradePrice(String(selectedQuote.price));
      setTradeCurrency(selectedQuote.currency);
    }
    setTradeModalOpen(true);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshMarket();
      const quotes = await api.getMarketQuotes([selectedSymbol]);
      setSelectedQuote(quotes[selectedSymbol] ?? null);
    } finally {
      setRefreshing(false);
    }
  };

  const handleTradeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const qtyNum = Number(tradeQty);
    const priceNum = Number(tradePrice);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setError('Ingresa una cantidad válida de nominales.');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setError('Ingresa un precio de compra/venta válido.');
      return;
    }

    setBusy(true);
    try {
      await onCreateTrade({
        accountId: tradeAccountId,
        symbol: tradeSymbol.trim().toUpperCase(),
        tvSymbol: tradeTvSymbol.trim() || tradeSymbol.trim().toUpperCase(),
        name: tradeName.trim() || tradeSymbol.trim().toUpperCase(),
        assetType: tradeAssetType,
        side: tradeSide,
        quantity: qtyNum,
        unitPrice: priceNum,
        currency: tradeCurrency,
        fees: Number(tradeFees) || 0,
        date: tradeDate,
        note: tradeNote.trim() || undefined,
        deductFromAccount: deductCash,
      });
      setTradeQty('');
      setTradeNote('');
      setTradeModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar operación');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.page}>
      <section className={styles.kpiRow}>
        <KpiCard
          label="Valuación actual del portafolio"
          value={formatMoney(totalValueUsd, 'USD')}
          subtext={`${positions.length} activos abiertos`}
          icon={<CandlestickChart size={16} />}
        />
        <KpiCard
          label="Capital invertido (Costo)"
          value={formatMoney(totalCostUsd, 'USD')}
          subtext="Suma ponderada de compras"
        />
        <KpiCard
          label="Ganancia / Pérdida total"
          value={formatSignedMoney(totalPnLUsd, 'USD')}
          subtext={`Rendimiento: ${formatPercent(totalPnLPercent)}`}
          tone={totalPnLUsd >= 0 ? 'positive' : 'negative'}
          icon={<TrendingUp size={16} />}
        />
      </section>

      <div className={styles.searchBarRow}>
        <div className={styles.searchWrap}>
          <div className={styles.searchInputWrap}>
            <Search size={16} />
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Buscar ticker internacional o CEDEAR (ej. SPY, AAPL, NVDA, AAPL.BA)..."
              value={searchQuery}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setDropdownOpen(true);
              }}
            />
          </div>

          {dropdownOpen && searchResults.length > 0 ? (
            <div className={styles.dropdown}>
              {searchResults.map((item) => (
                <button
                  key={item.symbol}
                  type="button"
                  className={styles.dropdownItem}
                  onClick={() => handleSelectMarketAsset(item)}
                >
                  <div className={styles.tickerMeta}>
                    <span className={styles.tickerCode}>{item.symbol}</span>
                    <span className={styles.tickerName}>{item.name}</span>
                  </div>
                  <span className={styles.exchangeTag}>
                    {item.exchange} · {item.currency}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className={styles.btnGroup}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw size={15} />
            <span>{refreshing ? 'Actualizando...' : 'Actualizar precios'}</span>
          </button>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => void openTradeModalForSelected()}
          >
            <Plus size={16} />
            <span>Registrar compra / venta</span>
          </button>
        </div>
      </div>

      <section className={styles.mainGrid}>
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>Mis Posiciones</h3>
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Ticker</th>
                  <th className={styles.alignRight}>Nominales</th>
                  <th className={styles.alignRight}>PPC</th>
                  <th className={styles.alignRight}>Actual</th>
                  <th className={styles.alignRight}>Valuación</th>
                  <th className={styles.alignRight}>G/P (USD)</th>
                </tr>
              </thead>
              <tbody>
                {positions.map((pos) => {
                  const isSelected = pos.symbol === selectedSymbol;
                  return (
                    <tr
                      key={`${pos.accountId}-${pos.symbol}`}
                      className={`${styles.tableRowClickable} ${
                        isSelected ? styles.tableRowSelected : ''
                      }`}
                      onClick={() => {
                        setSelectedSymbol(pos.symbol);
                        setSelectedTvSymbol(pos.tvSymbol);
                        setSelectedName(pos.name);
                      }}
                    >
                      <td>
                        <div className={styles.tickerCode}>{pos.symbol}</div>
                        <div className={styles.tickerName}>{pos.accountName}</div>
                      </td>
                      <td className={`${styles.alignRight} tabular`}>{pos.quantity}</td>
                      <td className={`${styles.alignRight} tabular`}>
                        {formatMoney(pos.avgBuyPrice, pos.currency)}
                      </td>
                      <td className={`${styles.alignRight} tabular`}>
                        {formatMoney(pos.currentPrice, pos.currency)}
                      </td>
                      <td className={`${styles.alignRight} tabular`}>
                        {formatMoney(pos.marketValueUsd, 'USD')}
                      </td>
                      <td
                        className={`${styles.alignRight} tabular ${
                          pos.unrealizedPnLUsd >= 0 ? styles.positive : styles.negative
                        }`}
                      >
                        <div>{formatSignedMoney(pos.unrealizedPnLUsd, 'USD')}</div>
                        <div>{formatPercent(pos.unrealizedPnLPercent)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h3 className={styles.panelTitle}>
                {selectedSymbol} — {selectedName}
              </h3>
            </div>
            {selectedQuote ? (
              <div className={styles.liveQuotePill}>
                <strong className="tabular">
                  {formatMoney(selectedQuote.price, selectedQuote.currency)}
                </strong>
                <span
                  className={`tabular ${
                    selectedQuote.changePercent >= 0 ? styles.positive : styles.negative
                  }`}
                >
                  {formatPercent(selectedQuote.changePercent)}
                </span>
              </div>
            ) : null}
          </div>

          <TradingViewWidget tvSymbol={selectedTvSymbol} />
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Historial de operaciones ({trades.length})</h3>
        </div>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Ticker</th>
                <th className={styles.alignRight}>Nominales</th>
                <th className={styles.alignRight}>Precio</th>
                <th className={styles.alignRight}>Total</th>
                <th className={styles.alignRight}>Eliminar</th>
              </tr>
            </thead>
            <tbody>
              {trades.map((tr) => (
                <tr key={tr.id}>
                  <td className="tabular">{tr.date}</td>
                  <td>{tr.side === 'buy' ? 'Compra' : 'Venta'}</td>
                  <td>
                    <strong>{tr.symbol}</strong>
                  </td>
                  <td className={`${styles.alignRight} tabular`}>{tr.quantity}</td>
                  <td className={`${styles.alignRight} tabular`}>
                    {formatMoney(tr.unitPrice, tr.currency)}
                  </td>
                  <td className={`${styles.alignRight} tabular`}>
                    {formatMoney(tr.quantity * tr.unitPrice + tr.fees, tr.currency)}
                  </td>
                  <td className={styles.alignRight}>
                    <button
                      type="button"
                      className={styles.deleteBtn}
                      onClick={() => void onDeleteTrade(tr.id)}
                      title="Eliminar operación"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={tradeModalOpen}
        title="Registrar operación de inversión"
        onClose={() => setTradeModalOpen(false)}
      >
        <form className={formStyles.form} onSubmit={handleTradeSubmit}>
          <div className={formStyles.segmented}>
            <button
              type="button"
              className={`${formStyles.segBtn} ${
                tradeSide === 'buy' ? formStyles.segBtnActiveIncome : ''
              }`}
              onClick={() => setTradeSide('buy')}
            >
              Compra
            </button>
            <button
              type="button"
              className={`${formStyles.segBtn} ${
                tradeSide === 'sell' ? formStyles.segBtnActiveExpense : ''
              }`}
              onClick={() => setTradeSide('sell')}
            >
              Venta
            </button>
          </div>

          <div className={formStyles.row2}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Ticker (ej. NVDA, SPY, AAPL.BA)</label>
              <input
                type="text"
                className={formStyles.input}
                value={tradeSymbol}
                onChange={(e) => setTradeSymbol(e.target.value.toUpperCase())}
                required
              />
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>Cuenta / Comitente</label>
              <select
                className={formStyles.select}
                value={tradeAccountId}
                onChange={(e) => setTradeAccountId(e.target.value)}
              >
                {fallbackAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.currency})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={formStyles.row2}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Nominales / Cantidad</label>
              <input
                type="number"
                step="any"
                min="0"
                placeholder="Ej. 5"
                className={formStyles.input}
                value={tradeQty}
                onChange={(e) => setTradeQty(e.target.value)}
                required
              />
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>Precio unitario ({tradeCurrency})</label>
              <input
                type="number"
                step="any"
                min="0"
                placeholder="Ej. 140.50"
                className={formStyles.input}
                value={tradePrice}
                onChange={(e) => setTradePrice(e.target.value)}
                required
              />
            </div>
          </div>

          <div className={formStyles.row2}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Moneda de operación</label>
              <select
                className={formStyles.select}
                value={tradeCurrency}
                onChange={(e) => setTradeCurrency(e.target.value as CurrencyCode)}
              >
                <option value="USD">USD</option>
                <option value="ARS">ARS</option>
              </select>
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>Fecha de operación</label>
              <input
                type="date"
                className={formStyles.input}
                value={tradeDate}
                onChange={(e) => setTradeDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className={formStyles.row2}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Comisión / Fees</label>
              <input
                type="number"
                step="any"
                min="0"
                className={formStyles.input}
                value={tradeFees}
                onChange={(e) => setTradeFees(e.target.value)}
              />
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>Nota (opcional)</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="Ej. Compra largo plazo"
                value={tradeNote}
                onChange={(e) => setTradeNote(e.target.value)}
              />
            </div>
          </div>

          <label className={formStyles.checkboxRow}>
            <input
              type="checkbox"
              checked={deductCash}
              onChange={(e) => setDeductCash(e.target.checked)}
            />
            <span>
              {tradeSide === 'buy'
                ? 'Descontar el monto del saldo líquido de la comitente'
                : 'Acreditar el monto en el saldo líquido de la comitente'}
            </span>
          </label>

          {error ? <div className={formStyles.errorBox}>{error}</div> : null}

          <div className={formStyles.actions}>
            <button
              type="button"
              className={formStyles.btnSecondary}
              onClick={() => setTradeModalOpen(false)}
            >
              Cancelar
            </button>
            <button type="submit" className={formStyles.btnPrimary} disabled={busy}>
              {busy ? 'Guardando...' : 'Guardar operación'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
