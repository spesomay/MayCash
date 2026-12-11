import { useEffect, useState, type FormEvent } from 'react';
import type { Account, Category, CreateTransactionDto } from '@maycash/shared';
import { Modal } from '../ui/Modal';
import { todayIsoDate } from '../../utils/format';
import formStyles from '../../styles/forms.module.css';

interface QuickTransactionModalProps {
  open: boolean;
  accounts: Account[];
  categories: Category[];
  onClose: () => void;
  onSubmit: (dto: CreateTransactionDto) => Promise<void>;
}

export function QuickTransactionModal({
  open,
  accounts,
  categories,
  onClose,
  onSubmit,
}: QuickTransactionModalProps) {
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayIsoDate());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredCategories = categories.filter(
    (c) => c.kind === type || c.kind === 'both'
  );

  useEffect(() => {
    if (!open) return;
    if (!accountId && accounts.length > 0) {
      setAccountId(accounts[0].id);
    }
  }, [open, accounts, accountId]);

  useEffect(() => {
    if (filteredCategories.length > 0) {
      const stillValid = filteredCategories.some((c) => c.id === categoryId);
      if (!stillValid) {
        setCategoryId(filteredCategories[0].id);
      }
    }
  }, [type, categories, categoryId, filteredCategories]);

  const selectedAccount = accounts.find((a) => a.id === accountId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const numAmount = Number(amount);
    if (!accountId) {
      setError('Selecciona una cuenta o cartera.');
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Ingresa un monto mayor a 0.');
      return;
    }

    const cat = filteredCategories.find((c) => c.id === categoryId);
    setSubmitting(true);
    try {
      await onSubmit({
        accountId,
        type,
        amount: numAmount,
        title: title.trim() || cat?.name || 'Movimiento',
        category: cat?.name ?? 'General',
        categoryId: cat?.id,
        note: note.trim() || undefined,
        date,
      });
      setTitle('');
      setAmount('');
      setNote('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} title="Anotar movimiento rápido" onClose={onClose}>
      <form className={formStyles.form} onSubmit={handleSubmit}>
        <div className={formStyles.segmented}>
          <button
            type="button"
            className={`${formStyles.segBtn} ${
              type === 'expense' ? formStyles.segBtnActiveExpense : ''
            }`}
            onClick={() => setType('expense')}
          >
            Gasto / Egreso
          </button>
          <button
            type="button"
            className={`${formStyles.segBtn} ${
              type === 'income' ? formStyles.segBtnActiveIncome : ''
            }`}
            onClick={() => setType('income')}
          >
            Ingreso
          </button>
        </div>

        <div className={formStyles.field}>
          <label className={formStyles.label} htmlFor="tx-account">
            Cartera / Cuenta {selectedAccount ? `(${selectedAccount.currency})` : ''}
          </label>
          <select
            id="tx-account"
            className={formStyles.select}
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.currency})
              </option>
            ))}
          </select>
        </div>

        <div className={formStyles.field}>
          <label className={formStyles.label} htmlFor="tx-title">
            {type === 'expense' ? '¿Qué compraste / Título?' : 'Concepto del ingreso'}
          </label>
          <input
            id="tx-title"
            type="text"
            placeholder="Ej. Reloj vintage, Aromatizador, Compra semanal..."
            className={formStyles.input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className={formStyles.row2}>
          <div className={formStyles.field}>
            <label className={formStyles.label} htmlFor="tx-amount">
              Monto ({selectedAccount?.currency ?? 'ARS'})
            </label>
            <input
              id="tx-amount"
              type="number"
              step="any"
              min="0"
              placeholder="0.00"
              className={formStyles.input}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label} htmlFor="tx-date">
              Fecha
            </label>
            <input
              id="tx-date"
              type="date"
              className={formStyles.input}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className={formStyles.field}>
          <label className={formStyles.label} htmlFor="tx-category">
            Categoría
          </label>
          <select
            id="tx-category"
            className={formStyles.select}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {filteredCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className={formStyles.field}>
          <label className={formStyles.label} htmlFor="tx-note">
            Detalle / Nota (opcional)
          </label>
          <input
            id="tx-note"
            type="text"
            placeholder="Ej. Supermercado, libro técnico, cuota gym..."
            className={formStyles.input}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {error ? <div className={formStyles.errorBox}>{error}</div> : null}

        <div className={formStyles.actions}>
          <button type="button" className={formStyles.btnSecondary} onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className={formStyles.btnPrimary} disabled={submitting}>
            {submitting ? 'Guardando...' : 'Guardar movimiento'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
