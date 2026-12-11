import { useState, type FormEvent } from 'react';
import { ArrowRightLeft, CreditCard, Plus, Trash2 } from 'lucide-react';
import type {
  Account,
  AccountType,
  CreateAccountDto,
  CreateTransferDto,
  CurrencyCode,
  PayCardDto,
} from '@maycash/shared';
import { Modal } from '../components/ui/Modal';
import { accountTypeLabel, formatMoney, todayIsoDate } from '../utils/format';
import formStyles from '../styles/forms.module.css';
import styles from './AccountsPage.module.css';

interface AccountsPageProps {
  accounts: Account[];
  fxMep: number;
  onCreateAccount: (dto: CreateAccountDto) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
  onTransfer: (dto: CreateTransferDto) => Promise<void>;
  onPayCard: (dto: PayCardDto) => Promise<void>;
}

export function AccountsPage({
  accounts,
  fxMep,
  onCreateAccount,
  onDeleteAccount,
  onTransfer,
  onPayCard,
}: AccountsPageProps) {
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [payCardModalOpen, setPayCardModalOpen] = useState(false);

  // Create account state
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('ewallet');
  const [institution, setInstitution] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('ARS');
  const [balance, setBalance] = useState('0');

  // Transfer state
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [trfAmount, setTrfAmount] = useState('');
  const [trfTargetAmount, setTrfTargetAmount] = useState('');
  const [trfNote, setTrfNote] = useState('');
  const [trfDate, setTrfDate] = useState(todayIsoDate());

  // Pay card state
  const [cardId, setCardId] = useState('');
  const [payerId, setPayerId] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(todayIsoDate());

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const liquidAccounts = accounts.filter((a) => a.type !== 'credit_card');
  const creditCards = accounts.filter((a) => a.type === 'credit_card');

  const openTransfer = () => {
    setError(null);
    if (liquidAccounts.length >= 2) {
      setFromId(liquidAccounts[0].id);
      setToId(liquidAccounts[1].id);
    }
    setTrfAmount('');
    setTrfTargetAmount('');
    setTrfNote('');
    setTransferModalOpen(true);
  };

  const openPayCard = () => {
    setError(null);
    if (creditCards.length > 0) {
      setCardId(creditCards[0].id);
      setPayAmount(String(creditCards[0].balance || ''));
    }
    if (liquidAccounts.length > 0) {
      setPayerId(liquidAccounts[0].id);
    }
    setPayCardModalOpen(true);
  };

  const fromAccount = accounts.find((a) => a.id === fromId);
  const toAccount = accounts.find((a) => a.id === toId);
  const isCrossCurrency =
    fromAccount && toAccount && fromAccount.currency !== toAccount.currency;

  const handleAmountChange = (val: string) => {
    setTrfAmount(val);
    if (isCrossCurrency && fromAccount && toAccount) {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0) {
        const converted =
          fromAccount.currency === 'ARS' ? n / fxMep : n * fxMep;
        setTrfTargetAmount(converted.toFixed(2));
      } else {
        setTrfTargetAmount('');
      }
    }
  };

  const handleCreateAccount = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onCreateAccount({
        name,
        type,
        institution: institution || undefined,
        currency,
        balance: Number(balance) || 0,
      });
      setName('');
      setInstitution('');
      setBalance('0');
      setAccountModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creando cuenta');
    } finally {
      setBusy(false);
    }
  };

  const handleTransfer = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const amountNum = Number(trfAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError('Ingresa un monto válido.');
      return;
    }
    setBusy(true);
    try {
      await onTransfer({
        fromAccountId: fromId,
        toAccountId: toId,
        amount: amountNum,
        targetAmount: isCrossCurrency ? Number(trfTargetAmount) || undefined : undefined,
        fxRateApplied: isCrossCurrency ? fxMep : undefined,
        note: trfNote || undefined,
        date: trfDate,
      });
      setTransferModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error en transferencia');
    } finally {
      setBusy(false);
    }
  };

  const handlePayCard = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const amountNum = Number(payAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError('Ingresa un monto válido.');
      return;
    }
    setBusy(true);
    try {
      await onPayCard({
        cardAccountId: cardId,
        fromAccountId: payerId,
        amount: amountNum,
        date: payDate,
      });
      setPayCardModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar pago');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <p className={styles.subtitle}>
          Efectivo, bancos, billeteras virtuales, tarjetas de crédito y comitentes en ARS / USD.
        </p>

        <div className={styles.toolbarButtons}>
          {creditCards.length > 0 && liquidAccounts.length > 0 ? (
            <button type="button" className={styles.btnAction} onClick={openPayCard}>
              <CreditCard size={16} />
              <span>Pagar tarjeta</span>
            </button>
          ) : null}

          {liquidAccounts.length >= 2 ? (
            <button type="button" className={styles.btnAction} onClick={openTransfer}>
              <ArrowRightLeft size={16} />
              <span>Transferir entre carteras</span>
            </button>
          ) : null}

          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => {
              setError(null);
              setAccountModalOpen(true);
            }}
          >
            <Plus size={16} />
            <span>Nueva cartera</span>
          </button>
        </div>
      </div>

      <section className={styles.grid}>
        {accounts.map((acc) => (
          <article key={acc.id} className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h3 className={styles.accountName}>{acc.name}</h3>
                <p className={styles.institution}>
                  {acc.institution ?? accountTypeLabel(acc.type)}
                </p>
              </div>
              <button
                type="button"
                className={styles.deleteBtn}
                onClick={() => void onDeleteAccount(acc.id)}
                title="Desactivar cartera"
              >
                <Trash2 size={15} />
              </button>
            </div>

            <div className={styles.badgeRow}>
              <span className={styles.typeBadge}>{accountTypeLabel(acc.type)}</span>
              <span className={styles.currencyBadge}>{acc.currency}</span>
            </div>

            <div className={styles.balanceBlock}>
              <span className={styles.balanceLabel}>
                {acc.type === 'credit_card' ? 'Consumo acumulado' : 'Saldo disponible'}
              </span>
              <span
                className={`${styles.balanceValue} tabular ${
                  acc.type === 'credit_card' && acc.balance > 0 ? styles.debtValue : ''
                }`}
              >
                {formatMoney(acc.balance, acc.currency)}
              </span>
            </div>
          </article>
        ))}
      </section>

      <Modal
        open={accountModalOpen}
        title="Crear cuenta o cartera"
        onClose={() => setAccountModalOpen(false)}
      >
        <form className={formStyles.form} onSubmit={handleCreateAccount}>
          <div className={formStyles.field}>
            <label className={formStyles.label}>Nombre</label>
            <input
              type="text"
              className={formStyles.input}
              placeholder="Ej. Ualá, Mercado Pago, Balanz USD, Visa..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className={formStyles.row2}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Tipo</label>
              <select
                className={formStyles.select}
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
              >
                <option value="cash">Efectivo</option>
                <option value="ewallet">Billetera Virtual</option>
                <option value="bank">Banco</option>
                <option value="credit_card">Tarjeta de Crédito</option>
                <option value="brokerage">Comitente de Inversión</option>
              </select>
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>Moneda</label>
              <select
                className={formStyles.select}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              >
                <option value="ARS">ARS (Pesos)</option>
                <option value="USD">USD (Dólares)</option>
              </select>
            </div>
          </div>

          <div className={formStyles.row2}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Entidad (opcional)</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="Ej. Balanz, BNA, Ualá"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
              />
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>
                {type === 'credit_card' ? 'Consumo inicial' : 'Saldo inicial'}
              </label>
              <input
                type="number"
                step="any"
                className={formStyles.input}
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
              />
            </div>
          </div>

          {error ? <div className={formStyles.errorBox}>{error}</div> : null}

          <div className={formStyles.actions}>
            <button
              type="button"
              className={formStyles.btnSecondary}
              onClick={() => setAccountModalOpen(false)}
            >
              Cancelar
            </button>
            <button type="submit" className={formStyles.btnPrimary} disabled={busy}>
              {busy ? 'Creando...' : 'Crear cartera'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={transferModalOpen}
        title="Transferencia interna entre carteras"
        onClose={() => setTransferModalOpen(false)}
      >
        <form className={formStyles.form} onSubmit={handleTransfer}>
          <div className={formStyles.row2}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Desde</label>
              <select
                className={formStyles.select}
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
              >
                {liquidAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.currency})
                  </option>
                ))}
              </select>
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>Hacia</label>
              <select
                className={formStyles.select}
                value={toId}
                onChange={(e) => setToId(e.target.value)}
              >
                {liquidAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.currency})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={formStyles.row2}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>
                Monto salida ({fromAccount?.currency ?? 'ARS'})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                className={formStyles.input}
                value={trfAmount}
                onChange={(e) => handleAmountChange(e.target.value)}
                required
              />
            </div>

            {isCrossCurrency ? (
              <div className={formStyles.field}>
                <label className={formStyles.label}>
                  Monto recibido ({toAccount?.currency})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  className={formStyles.input}
                  value={trfTargetAmount}
                  onChange={(e) => setTrfTargetAmount(e.target.value)}
                  required
                />
              </div>
            ) : (
              <div className={formStyles.field}>
                <label className={formStyles.label}>Fecha</label>
                <input
                  type="date"
                  className={formStyles.input}
                  value={trfDate}
                  onChange={(e) => setTrfDate(e.target.value)}
                  required
                />
              </div>
            )}
          </div>

          {isCrossCurrency ? (
            <div className={formStyles.field}>
              <label className={formStyles.label}>Fecha</label>
              <input
                type="date"
                className={formStyles.input}
                value={trfDate}
                onChange={(e) => setTrfDate(e.target.value)}
                required
              />
            </div>
          ) : null}

          <div className={formStyles.field}>
            <label className={formStyles.label}>Nota (opcional)</label>
            <input
              type="text"
              className={formStyles.input}
              placeholder="Ej. Fondeo comitente Balanz"
              value={trfNote}
              onChange={(e) => setTrfNote(e.target.value)}
            />
          </div>

          {error ? <div className={formStyles.errorBox}>{error}</div> : null}

          <div className={formStyles.actions}>
            <button
              type="button"
              className={formStyles.btnSecondary}
              onClick={() => setTransferModalOpen(false)}
            >
              Cancelar
            </button>
            <button type="submit" className={formStyles.btnPrimary} disabled={busy}>
              {busy ? 'Transfiriendo...' : 'Confirmar transferencia'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={payCardModalOpen}
        title="Pagar saldo de tarjeta de crédito"
        onClose={() => setPayCardModalOpen(false)}
      >
        <form className={formStyles.form} onSubmit={handlePayCard}>
          <div className={formStyles.field}>
            <label className={formStyles.label}>Tarjeta a pagar</label>
            <select
              className={formStyles.select}
              value={cardId}
              onChange={(e) => setCardId(e.target.value)}
            >
              {creditCards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Debe {formatMoney(c.balance, c.currency)})
                </option>
              ))}
            </select>
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label}>Descontar desde cuenta líquida</label>
            <select
              className={formStyles.select}
              value={payerId}
              onChange={(e) => setPayerId(e.target.value)}
            >
              {liquidAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({formatMoney(a.balance, a.currency)})
                </option>
              ))}
            </select>
          </div>

          <div className={formStyles.row2}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Monto a abonar</label>
              <input
                type="number"
                step="any"
                min="0"
                className={formStyles.input}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                required
              />
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>Fecha</label>
              <input
                type="date"
                className={formStyles.input}
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                required
              />
            </div>
          </div>

          {error ? <div className={formStyles.errorBox}>{error}</div> : null}

          <div className={formStyles.actions}>
            <button
              type="button"
              className={formStyles.btnSecondary}
              onClick={() => setPayCardModalOpen(false)}
            >
              Cancelar
            </button>
            <button type="submit" className={formStyles.btnPrimary} disabled={busy}>
              {busy ? 'Procesando...' : 'Registrar pago'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
