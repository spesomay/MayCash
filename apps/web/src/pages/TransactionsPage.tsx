import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  ArrowLeft,
  Check,
  FolderOpen,
  FolderPlus,
  List,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Account,
  CategoryKind,
  CategorySectionSummary,
  CreateCategoryDto,
  CreateTransactionDto,
  Transaction,
  UpdateCategoryDto,
} from '@maycash/shared';
import { Modal } from '../components/ui/Modal';
import { formatMoney, todayIsoDate } from '../utils/format';
import formStyles from '../styles/forms.module.css';
import styles from './TransactionsPage.module.css';

interface TransactionsPageProps {
  accounts: Account[];
  sections: CategorySectionSummary[];
  transactions: Transaction[];
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  onOpenQuickTransaction: () => void;
  onCreateTransaction: (dto: CreateTransactionDto) => Promise<void>;
  onDeleteTransaction: (id: string) => Promise<void>;
  onCreateCategory: (dto: CreateCategoryDto) => Promise<void>;
  onUpdateCategory: (id: string, dto: UpdateCategoryDto) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

export function TransactionsPage({
  accounts,
  sections,
  transactions,
  selectedCategoryId,
  onSelectCategory,
  onOpenQuickTransaction,
  onCreateTransaction,
  onDeleteTransaction,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
}: TransactionsPageProps) {
  const [viewMode, setViewMode] = useState<'sections' | 'all'>('sections');
  const [accountFilter, setAccountFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Create new section modal
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [secName, setSecName] = useState('');
  const [secDesc, setSecDesc] = useState('');
  const [secKind, setSecKind] = useState<CategoryKind>('expense');
  const [secColor, setSecColor] = useState('#6366f1');
  const [creatingSec, setCreatingSec] = useState(false);

  // Inline rename state (works in both card grid & detail header)
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);

  // Inline quick add inside a selected section
  const [itemTitle, setItemTitle] = useState('');
  const [itemAmount, setItemAmount] = useState('');
  const [itemAccountId, setItemAccountId] = useState('');
  const [itemDate, setItemDate] = useState(todayIsoDate());
  const [itemNote, setItemNote] = useState('');
  const [itemType, setItemType] = useState<'expense' | 'income'>('expense');
  const [addingItem, setAddingItem] = useState(false);
  const [itemError, setItemError] = useState<string | null>(null);

  const accountMap = new Map(accounts.map((a) => [a.id, a]));
  const activeSection = selectedCategoryId
    ? sections.find((s) => s.category.id === selectedCategoryId) ?? null
    : null;

  useEffect(() => {
    if (!itemAccountId && accounts.length > 0) {
      setItemAccountId(accounts[0].id);
    }
  }, [accounts, itemAccountId]);

  useEffect(() => {
    if (activeSection) {
      setItemType(activeSection.category.kind === 'income' ? 'income' : 'expense');
      setItemError(null);
      setEditingCategoryId(null);
      setRenameError(null);
    }
  }, [activeSection?.category.id]);

  const startRename = (categoryId: string, currentName: string) => {
    setEditingCategoryId(categoryId);
    setEditingName(currentName);
    setRenameError(null);
  };

  const cancelRename = () => {
    setEditingCategoryId(null);
    setEditingName('');
    setRenameError(null);
  };

  const confirmRename = async (categoryId: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      setRenameError('El nombre de la sección no puede quedar vacío.');
      return;
    }

    setRenaming(true);
    setRenameError(null);
    try {
      await onUpdateCategory(categoryId, { name: trimmed });
      setEditingCategoryId(null);
      setEditingName('');
    } catch (err) {
      setRenameError(err instanceof Error ? err.message : 'No se pudo renombrar');
    } finally {
      setRenaming(false);
    }
  };

  const handleRenameKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    categoryId: string
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void confirmRename(categoryId);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelRename();
    }
  };

  const handleCreateSection = async (e: FormEvent) => {
    e.preventDefault();
    if (!secName.trim()) return;
    setCreatingSec(true);
    try {
      await onCreateCategory({
        name: secName.trim(),
        description: secDesc.trim() || undefined,
        kind: secKind,
        icon: 'folder',
        color: secColor,
      });
      setSecName('');
      setSecDesc('');
      setSectionModalOpen(false);
    } finally {
      setCreatingSec(false);
    }
  };

  const handleAddItemInSection = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeSection) return;
    setItemError(null);

    const amountNum = Number(itemAmount);
    if (!itemTitle.trim()) {
      setItemError('Escribe qué compraste o el título del ítem.');
      return;
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setItemError('Ingresa un monto mayor a 0.');
      return;
    }
    if (!itemAccountId) {
      setItemError('Elige la cartera o cuenta de donde salió la plata.');
      return;
    }

    setAddingItem(true);
    try {
      await onCreateTransaction({
        accountId: itemAccountId,
        type: itemType,
        amount: amountNum,
        title: itemTitle.trim(),
        category: activeSection.category.name,
        categoryId: activeSection.category.id,
        note: itemNote.trim() || undefined,
        date: itemDate,
      });
      setItemTitle('');
      setItemAmount('');
      setItemNote('');
    } catch (err) {
      setItemError(err instanceof Error ? err.message : 'No se pudo guardar el ítem');
    } finally {
      setAddingItem(false);
    }
  };

  // ================= DETAIL VIEW OF A SECTION (FOLDER) =================
  if (activeSection) {
    const sectionItems = transactions.filter(
      (tx) =>
        (tx.type === 'expense' || tx.type === 'income') &&
        (tx.categoryId === activeSection.category.id ||
          tx.category.trim().toLowerCase() ===
            activeSection.category.name.trim().toLowerCase())
    );

    const selectedAccount = accountMap.get(itemAccountId);
    const isEditingThis = editingCategoryId === activeSection.category.id;

    return (
      <div className={styles.page}>
        <div className={styles.detailHeader}>
          <div className={styles.detailLeft}>
            <button
              type="button"
              className={styles.backBtn}
              onClick={() => onSelectCategory(null)}
            >
              <ArrowLeft size={15} />
              <span>Volver a todas las secciones</span>
            </button>

            {isEditingThis ? (
              <div>
                <div className={styles.inlineRenameForm}>
                  <input
                    type="text"
                    className={styles.inlineRenameInput}
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => handleRenameKeyDown(e, activeSection.category.id)}
                    aria-label="Nuevo nombre de sección"
                    autoFocus
                  />
                  <button
                    type="button"
                    className={`${styles.inlineActionBtn} ${styles.inlineActionConfirm}`}
                    onClick={() => void confirmRename(activeSection.category.id)}
                    disabled={renaming}
                    title="Guardar nombre"
                  >
                    <Check size={16} />
                  </button>
                  <button
                    type="button"
                    className={styles.inlineActionBtn}
                    onClick={cancelRename}
                    disabled={renaming}
                    title="Cancelar edición"
                  >
                    <X size={16} />
                  </button>
                </div>
                {renameError ? <p className={styles.inlineError}>{renameError}</p> : null}
              </div>
            ) : (
              <div className={styles.titleRow}>
                <h2 className={styles.detailTitle}>{activeSection.category.name}</h2>
                <button
                  type="button"
                  className={styles.pencilBtn}
                  onClick={() =>
                    startRename(activeSection.category.id, activeSection.category.name)
                  }
                  title="Renombrar sección"
                  aria-label="Renombrar sección"
                >
                  <Pencil size={15} />
                </button>
              </div>
            )}

            {activeSection.category.description ? (
              <p className={styles.sectionDesc}>{activeSection.category.description}</p>
            ) : null}
          </div>

          <div className={styles.detailStats}>
            {activeSection.totalByCurrency.ARS > 0 ? (
              <div className={styles.statBox}>
                <span className={styles.statLabel}>Total ARS</span>
                <span className={`${styles.statValue} tabular`}>
                  {formatMoney(activeSection.totalByCurrency.ARS, 'ARS')}
                </span>
              </div>
            ) : null}

            {activeSection.totalByCurrency.USD > 0 ? (
              <div className={styles.statBox}>
                <span className={styles.statLabel}>Total USD</span>
                <span className={`${styles.statValue} tabular`}>
                  {formatMoney(activeSection.totalByCurrency.USD, 'USD')}
                </span>
              </div>
            ) : null}

            <div className={styles.statBox}>
              <span className={styles.statLabel}>
                Consolidado ({activeSection.displayCurrency})
              </span>
              <span className={`${styles.statValue} tabular`}>
                {formatMoney(activeSection.totalInDisplay, activeSection.displayCurrency)}
              </span>
            </div>

            <button
              type="button"
              className={styles.deleteBtn}
              title="Archivar sección"
              onClick={async () => {
                await onDeleteCategory(activeSection.category.id);
                onSelectCategory(null);
              }}
            >
              <Trash2 size={17} />
            </button>
          </div>
        </div>

        <form className={styles.quickAddCard} onSubmit={handleAddItemInSection}>
          <div className={styles.toolbar}>
            <h3 className={styles.quickAddTitle}>
              Agregar nuevo ítem en {activeSection.category.name}
            </h3>
            {activeSection.category.kind === 'both' ? (
              <div className={styles.viewSwitch}>
                <button
                  type="button"
                  className={`${styles.viewBtn} ${
                    itemType === 'expense' ? styles.viewBtnActive : ''
                  }`}
                  onClick={() => setItemType('expense')}
                >
                  Gasto
                </button>
                <button
                  type="button"
                  className={`${styles.viewBtn} ${
                    itemType === 'income' ? styles.viewBtnActive : ''
                  }`}
                  onClick={() => setItemType('income')}
                >
                  Ingreso
                </button>
              </div>
            ) : null}
          </div>

          <div className={styles.quickAddGrid}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>¿Qué compraste / Título?</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="Ej. Reloj vintage, Aromatizador..."
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                required
              />
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>
                Monto ({selectedAccount?.currency ?? 'ARS'})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                className={formStyles.input}
                placeholder="0.00"
                value={itemAmount}
                onChange={(e) => setItemAmount(e.target.value)}
                required
              />
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>Cartera / Cuenta</label>
              <select
                className={formStyles.select}
                value={itemAccountId}
                onChange={(e) => setItemAccountId(e.target.value)}
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.currency})
                  </option>
                ))}
              </select>
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>Fecha</label>
              <input
                type="date"
                className={formStyles.input}
                value={itemDate}
                onChange={(e) => setItemDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className={styles.quickAddSecondRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Nota adicional (opcional)</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="Detalle extra, local, regalo para quién..."
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
              />
            </div>

            <button type="submit" className={styles.btnPrimary} disabled={addingItem}>
              <Plus size={16} />
              <span>
                {addingItem ? 'Guardando...' : `Agregar a ${activeSection.category.name}`}
              </span>
            </button>
          </div>

          {itemError ? <div className={formStyles.errorBox}>{itemError}</div> : null}
        </form>

        {sectionItems.length === 0 ? (
          <div className={styles.emptyState}>
            Todavía no anotaste ningún ítem en <strong>{activeSection.category.name}</strong>. Usa
            el formulario de arriba para cargar el primero.
          </div>
        ) : (
          <div className={styles.itemList}>
            {sectionItems.map((tx) => {
              const acc = accountMap.get(tx.accountId);
              const isIncome = tx.type === 'income';
              return (
                <article key={tx.id} className={styles.itemRow}>
                  <div className={styles.itemMain}>
                    <span className={styles.itemTitle}>{tx.title}</span>
                    <div className={styles.itemMeta}>
                      <span className={styles.accountPill}>{acc?.name ?? 'Cuenta'}</span>
                      <span className="tabular">{tx.date}</span>
                      {tx.note ? <span>· {tx.note}</span> : null}
                    </div>
                  </div>

                  <div className={styles.itemRight}>
                    <span
                      className={`${styles.itemAmount} tabular ${
                        isIncome ? styles.positive : styles.negative
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatMoney(tx.amount, tx.currency)}
                    </span>
                    <button
                      type="button"
                      className={styles.deleteBtn}
                      title="Eliminar ítem y revertir saldo"
                      onClick={() => void onDeleteTransaction(tx.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ================= MAIN VIEW: FOLDERS GRID OR FLAT TABLE =================
  const filteredTransactions = transactions.filter((tx) => {
    if (accountFilter !== 'all' && tx.accountId !== accountFilter) return false;
    if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
    return true;
  });

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <div className={styles.viewSwitch} role="tablist">
          <button
            type="button"
            className={`${styles.viewBtn} ${
              viewMode === 'sections' ? styles.viewBtnActive : ''
            }`}
            onClick={() => setViewMode('sections')}
          >
            <FolderOpen size={15} />
            <span>Secciones / Carpetas ({sections.length})</span>
          </button>
          <button
            type="button"
            className={`${styles.viewBtn} ${
              viewMode === 'all' ? styles.viewBtnActive : ''
            }`}
            onClick={() => setViewMode('all')}
          >
            <List size={15} />
            <span>Todos los movimientos</span>
          </button>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.btnAction}
            onClick={() => setSectionModalOpen(true)}
          >
            <FolderPlus size={16} />
            <span>Nueva sección</span>
          </button>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={onOpenQuickTransaction}
          >
            <Plus size={16} />
            <span>Movimiento rápido</span>
          </button>
        </div>
      </div>

      {viewMode === 'sections' ? (
        <section className={styles.sectionsGrid}>
          {sections.map((sec) => {
            const kindLabel =
              sec.category.kind === 'income'
                ? 'Ingresos'
                : sec.category.kind === 'both'
                  ? 'Mixta'
                  : 'Gastos';
            const isEditingCard = editingCategoryId === sec.category.id;

            return (
              <article key={sec.category.id} className={styles.sectionCard}>
                <div>
                  <div className={styles.sectionCardTop}>
                    <div className={styles.folderIconWrap}>
                      <FolderOpen size={18} />
                    </div>
                    <div className={styles.cardTopRight}>
                      <span className={styles.kindTag}>{kindLabel}</span>
                      <button
                        type="button"
                        className={styles.pencilBtn}
                        onClick={() => startRename(sec.category.id, sec.category.name)}
                        title={`Renombrar ${sec.category.name}`}
                        aria-label={`Renombrar ${sec.category.name}`}
                      >
                        <Pencil size={14} />
                      </button>
                    </div>
                  </div>

                  {isEditingCard ? (
                    <div>
                      <div className={styles.inlineRenameForm}>
                        <input
                          type="text"
                          className={styles.inlineRenameInput}
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => handleRenameKeyDown(e, sec.category.id)}
                          aria-label="Nuevo nombre de sección"
                          autoFocus
                        />
                        <button
                          type="button"
                          className={`${styles.inlineActionBtn} ${styles.inlineActionConfirm}`}
                          onClick={() => void confirmRename(sec.category.id)}
                          disabled={renaming}
                          title="Confirmar"
                        >
                          <Check size={15} />
                        </button>
                        <button
                          type="button"
                          className={styles.inlineActionBtn}
                          onClick={cancelRename}
                          disabled={renaming}
                          title="Cancelar"
                        >
                          <X size={15} />
                        </button>
                      </div>
                      {renameError ? <p className={styles.inlineError}>{renameError}</p> : null}
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={styles.sectionCardOpenBtn}
                      onClick={() => onSelectCategory(sec.category.id)}
                    >
                      <h3 className={styles.sectionName}>{sec.category.name}</h3>
                      {sec.category.description ? (
                        <p className={styles.sectionDesc}>{sec.category.description}</p>
                      ) : null}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className={styles.sectionCardOpenBtn}
                  onClick={() => onSelectCategory(sec.category.id)}
                >
                  <div className={styles.sectionCardFooter}>
                    <div>
                      <span className={styles.sectionTotalLabel}>
                        Total ({sec.displayCurrency})
                      </span>
                      <span className={`${styles.sectionTotalValue} tabular`}>
                        {formatMoney(sec.totalInDisplay, sec.displayCurrency)}
                      </span>
                    </div>
                    <div className={styles.sectionMetaRight}>
                      <div>{sec.itemCount} ítems</div>
                      {sec.lastDate ? <div className="tabular">{sec.lastDate}</div> : null}
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </section>
      ) : (
        <>
          <div className={styles.filters}>
            <select
              className={styles.filterSelect}
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
            >
              <option value="all">Todas las carteras</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            <select
              className={styles.filterSelect}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">Todas las secciones</option>
              {sections.map((s) => (
                <option key={s.category.id} value={s.category.name}>
                  {s.category.name}
                </option>
              ))}
              <option value="Transferencia">Transferencia</option>
              <option value="Pago de Tarjeta">Pago de Tarjeta</option>
            </select>
          </div>

          <div className={styles.tableCard}>
            {filteredTransactions.length === 0 ? (
              <div className={styles.emptyState}>
                No hay movimientos con los filtros seleccionados.
              </div>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Ítem / Título</th>
                    <th>Sección</th>
                    <th>Cartera</th>
                    <th className={styles.alignRight}>Monto</th>
                    <th className={styles.alignRight}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((tx) => {
                    const acc = accountMap.get(tx.accountId);
                    const isPositive = tx.type === 'income' || tx.type === 'transfer_in';
                    const isTransfer =
                      tx.type === 'transfer_in' ||
                      tx.type === 'transfer_out' ||
                      tx.type === 'card_payment';
                    return (
                      <tr key={tx.id}>
                        <td className="tabular">{tx.date}</td>
                        <td>
                          <strong>{tx.title}</strong>
                          {tx.note ? (
                            <div className={styles.sectionDesc}>{tx.note}</div>
                          ) : null}
                        </td>
                        <td>
                          <span className={styles.catBadge}>{tx.category}</span>
                        </td>
                        <td>{acc?.name ?? 'Cuenta'}</td>
                        <td
                          className={`${styles.alignRight} tabular ${
                            isTransfer
                              ? styles.neutral
                              : isPositive
                                ? styles.positive
                                : styles.negative
                          }`}
                        >
                          {isPositive ? '+' : '-'}
                          {formatMoney(tx.amount, tx.currency)}
                        </td>
                        <td className={styles.alignRight}>
                          <button
                            type="button"
                            className={styles.deleteBtn}
                            onClick={() => void onDeleteTransaction(tx.id)}
                            title="Eliminar y revertir saldo"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      <Modal
        open={sectionModalOpen}
        title="Crear nueva sección / carpeta"
        onClose={() => setSectionModalOpen(false)}
      >
        <form className={formStyles.form} onSubmit={handleCreateSection}>
          <div className={formStyles.field}>
            <label className={formStyles.label}>Nombre de la sección</label>
            <input
              type="text"
              className={formStyles.input}
              placeholder="Ej. Regalos, Estudio, Tecnología, Viajes..."
              value={secName}
              onChange={(e) => setSecName(e.target.value)}
              required
            />
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label}>Descripción breve (opcional)</label>
            <input
              type="text"
              className={formStyles.input}
              placeholder="Ej. Compras para cumpleaños y fechas especiales"
              value={secDesc}
              onChange={(e) => setSecDesc(e.target.value)}
            />
          </div>

          <div className={formStyles.row2}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Tipo</label>
              <select
                className={formStyles.select}
                value={secKind}
                onChange={(e) => setSecKind(e.target.value as CategoryKind)}
              >
                <option value="expense">Gastos</option>
                <option value="income">Ingresos</option>
                <option value="both">Mixta (Gastos e Ingresos)</option>
              </select>
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>Color identificador</label>
              <input
                type="color"
                className={formStyles.input}
                value={secColor}
                onChange={(e) => setSecColor(e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.actions}>
            <button
              type="button"
              className={formStyles.btnSecondary}
              onClick={() => setSectionModalOpen(false)}
            >
              Cancelar
            </button>
            <button type="submit" className={formStyles.btnPrimary} disabled={creatingSec}>
              {creatingSec ? 'Creando...' : 'Crear sección'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
