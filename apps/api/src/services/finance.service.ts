import {
  mockAccounts,
  mockCategories,
  mockInvestmentTrades,
  mockTransactions,
  type Account,
  type Category,
  type CategorySectionSummary,
  type CreateAccountDto,
  type CreateCategoryDto,
  type CreateInvestmentTradeDto,
  type CreateTransactionDto,
  type CreateTransferDto,
  type CurrencyCode,
  type DashboardSummary,
  type InvestmentPosition,
  type InvestmentTrade,
  type PayCardDto,
  type Transaction,
  type UpdateAccountDto,
  type UpdateCategoryDto,
  type UpdateTransactionDto,
} from '@maycash/shared';
import { getDatabaseMode } from '../config/db';
import { AccountModel, type AccountDoc } from '../models/Account.model';
import { CategoryModel, type CategoryDoc } from '../models/Category.model';
import { TransactionModel, type TransactionDoc } from '../models/Transaction.model';
import {
  InvestmentTradeModel,
  type InvestmentTradeDoc,
} from '../models/InvestmentTrade.model';
import { mapToTradingViewSymbol, marketService } from './market.service';

function toAccountDto(doc: AccountDoc): Account {
  return {
    id: String(doc._id),
    name: doc.name,
    type: doc.type,
    institution: doc.institution,
    currency: doc.currency,
    balance: doc.balance,
    color: doc.color,
    active: doc.active,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toCategoryDto(doc: CategoryDoc): Category {
  return {
    id: String(doc._id),
    name: doc.name,
    description: doc.description,
    kind: doc.kind,
    icon: doc.icon,
    color: doc.color,
    active: doc.active,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toTransactionDto(doc: TransactionDoc): Transaction {
  return {
    id: String(doc._id),
    accountId: doc.accountId,
    type: doc.type,
    amount: doc.amount,
    currency: doc.currency,
    title: doc.title || doc.note || doc.category,
    category: doc.category,
    categoryId: doc.categoryId,
    note: doc.note,
    date: doc.date,
    transferGroupId: doc.transferGroupId,
    counterpartyAccountId: doc.counterpartyAccountId,
    fxRateApplied: doc.fxRateApplied,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toTradeDto(doc: InvestmentTradeDoc): InvestmentTrade {
  return {
    id: String(doc._id),
    accountId: doc.accountId,
    symbol: doc.symbol,
    tvSymbol: doc.tvSymbol,
    name: doc.name,
    assetType: doc.assetType,
    side: doc.side,
    quantity: doc.quantity,
    unitPrice: doc.unitPrice,
    currency: doc.currency,
    fees: doc.fees,
    date: doc.date,
    note: doc.note,
    deductFromAccount: doc.deductFromAccount,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  fxRate: number
): number {
  if (from === to) return amount;
  if (from === 'ARS' && to === 'USD') return amount / fxRate;
  return amount * fxRate;
}

class FinanceService {
  private memAccounts: Account[] = mockAccounts.map((a) => ({ ...a }));
  private memCategories: Category[] = mockCategories.map((c) => ({ ...c }));
  private memTransactions: Transaction[] = mockTransactions.map((t) => ({ ...t }));
  private memTrades: InvestmentTrade[] = mockInvestmentTrades.map((i) => ({ ...i }));

  private isDbReady(): boolean {
    return getDatabaseMode() === 'mongodb';
  }

  async ensureSeedData(): Promise<void> {
    if (!this.isDbReady()) return;

    const existingAccounts = await AccountModel.countDocuments();
    if (existingAccounts === 0) {
      const insertedAccounts = await AccountModel.insertMany(
        mockAccounts.map((acc) => ({
          name: acc.name,
          type: acc.type,
          institution: acc.institution,
          currency: acc.currency,
          balance: acc.balance,
          color: acc.color,
          active: acc.active,
        }))
      );

      const idMap = new Map<string, string>();
      mockAccounts.forEach((orig, idx) => {
        idMap.set(orig.id, String(insertedAccounts[idx]._id));
      });

      const insertedCategories = await CategoryModel.insertMany(
        mockCategories.map((cat) => ({
          name: cat.name,
          kind: cat.kind,
          icon: cat.icon,
          color: cat.color,
          active: cat.active,
        }))
      );
      const catIdMap = new Map<string, string>();
      mockCategories.forEach((orig, idx) => {
        catIdMap.set(orig.id, String(insertedCategories[idx]._id));
      });

      await TransactionModel.insertMany(
        mockTransactions.map((tx) => ({
          accountId: idMap.get(tx.accountId) ?? tx.accountId,
          type: tx.type,
          amount: tx.amount,
          currency: tx.currency,
          title: tx.title,
          category: tx.category,
          categoryId: tx.categoryId ? catIdMap.get(tx.categoryId) : undefined,
          note: tx.note,
          date: tx.date,
        }))
      );

      await InvestmentTradeModel.insertMany(
        mockInvestmentTrades.map((tr) => ({
          accountId: idMap.get(tr.accountId) ?? tr.accountId,
          symbol: tr.symbol,
          tvSymbol: tr.tvSymbol,
          name: tr.name,
          assetType: tr.assetType,
          side: tr.side,
          quantity: tr.quantity,
          unitPrice: tr.unitPrice,
          currency: tr.currency,
          fees: tr.fees,
          date: tr.date,
          note: tr.note,
          deductFromAccount: tr.deductFromAccount ?? false,
        }))
      );
      console.log('[MayCash API] Colecciones iniciales sembradas en MongoDB Atlas');
    } else {
      const existingCategories = await CategoryModel.countDocuments();
      if (existingCategories === 0) {
        await CategoryModel.insertMany(
          mockCategories.map((cat) => ({
            name: cat.name,
            kind: cat.kind,
            icon: cat.icon,
            color: cat.color,
            active: cat.active,
          }))
        );
      }
    }
  }

  // ================= ACCOUNTS =================
  async getAccounts(): Promise<Account[]> {
    if (!this.isDbReady()) {
      return this.memAccounts.filter((a) => a.active);
    }
    const docs = await AccountModel.find({ active: true }).sort({ createdAt: 1 });
    return docs.map(toAccountDto);
  }

  async createAccount(dto: CreateAccountDto): Promise<Account> {
    if (!this.isDbReady()) {
      const now = new Date().toISOString();
      const created: Account = {
        id: `acc-${Date.now()}`,
        name: dto.name.trim(),
        type: dto.type,
        institution: dto.institution?.trim(),
        currency: dto.currency,
        balance: Number(dto.balance) || 0,
        color: dto.color ?? '#3b82f6',
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      this.memAccounts.push(created);
      return created;
    }

    const doc = await AccountModel.create({
      name: dto.name.trim(),
      type: dto.type,
      institution: dto.institution?.trim(),
      currency: dto.currency,
      balance: Number(dto.balance) || 0,
      color: dto.color ?? '#3b82f6',
      active: true,
    });
    return toAccountDto(doc);
  }

  async updateAccount(id: string, dto: UpdateAccountDto): Promise<Account | null> {
    if (!this.isDbReady()) {
      const idx = this.memAccounts.findIndex((a) => a.id === id);
      if (idx === -1) return null;
      const updated: Account = {
        ...this.memAccounts[idx],
        ...dto,
        updatedAt: new Date().toISOString(),
      };
      this.memAccounts[idx] = updated;
      return updated;
    }

    const doc = await AccountModel.findByIdAndUpdate(id, dto, { new: true });
    return doc ? toAccountDto(doc) : null;
  }

  async deleteAccount(id: string): Promise<boolean> {
    if (!this.isDbReady()) {
      const acc = this.memAccounts.find((a) => a.id === id);
      if (!acc) return false;
      acc.active = false;
      acc.updatedAt = new Date().toISOString();
      return true;
    }

    const doc = await AccountModel.findByIdAndUpdate(id, { active: false }, { new: true });
    return Boolean(doc);
  }

  // ================= CATEGORIES =================
  async getCategories(): Promise<Category[]> {
    if (!this.isDbReady()) {
      return this.memCategories.filter((c) => c.active);
    }
    const docs = await CategoryModel.find({ active: true }).sort({ name: 1 });
    return docs.map(toCategoryDto);
  }

  async getCategorySections(
    displayCurrency: CurrencyCode = 'USD'
  ): Promise<CategorySectionSummary[]> {
    const [categories, transactions, fx] = await Promise.all([
      this.getCategories(),
      this.getTransactions(),
      marketService.getFxRates(),
    ]);

    const fxRate = fx.mep || 1180;

    return categories.map((category) => {
      const matching = transactions.filter(
        (tx) =>
          (tx.type === 'expense' || tx.type === 'income') &&
          (tx.categoryId === category.id ||
            tx.category.trim().toLowerCase() === category.name.trim().toLowerCase())
      );

      const totalByCurrency: Record<CurrencyCode, number> = { ARS: 0, USD: 0 };
      let lastDate: string | undefined;

      for (const tx of matching) {
        totalByCurrency[tx.currency] += tx.amount;
        if (!lastDate || tx.date > lastDate) {
          lastDate = tx.date;
        }
      }

      const totalInDisplay =
        convertCurrency(totalByCurrency.ARS, 'ARS', displayCurrency, fxRate) +
        convertCurrency(totalByCurrency.USD, 'USD', displayCurrency, fxRate);

      return {
        category,
        itemCount: matching.length,
        totalByCurrency,
        totalInDisplay: Number(totalInDisplay.toFixed(2)),
        displayCurrency,
        lastDate,
      };
    });
  }

  async createCategory(dto: CreateCategoryDto): Promise<Category> {
    if (!this.isDbReady()) {
      const now = new Date().toISOString();
      const created: Category = {
        id: `cat-${Date.now()}`,
        name: dto.name.trim(),
        description: dto.description?.trim(),
        kind: dto.kind,
        icon: dto.icon || 'tag',
        color: dto.color || '#6366f1',
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      this.memCategories.push(created);
      return created;
    }

    const doc = await CategoryModel.create({
      name: dto.name.trim(),
      description: dto.description?.trim(),
      kind: dto.kind,
      icon: dto.icon || 'tag',
      color: dto.color || '#6366f1',
      active: true,
    });
    return toCategoryDto(doc);
  }

  async updateCategory(
    id: string,
    dto: UpdateCategoryDto
  ): Promise<Category | { error: string } | null> {
    if (dto.name !== undefined && !dto.name.trim()) {
      return { error: 'El nombre de la sección no puede estar vacío' };
    }

    const nextName = dto.name?.trim();
    const nextDescription =
      dto.description !== undefined ? dto.description.trim() : undefined;

    if (!this.isDbReady()) {
      const idx = this.memCategories.findIndex((c) => c.id === id && c.active);
      if (idx === -1) return null;

      const prev = this.memCategories[idx];
      const updated: Category = {
        ...prev,
        ...(nextName !== undefined ? { name: nextName } : {}),
        ...(nextDescription !== undefined ? { description: nextDescription } : {}),
        ...(dto.kind !== undefined ? { kind: dto.kind } : {}),
        ...(dto.color !== undefined ? { color: dto.color } : {}),
        ...(dto.icon !== undefined ? { icon: dto.icon } : {}),
        updatedAt: new Date().toISOString(),
      };
      this.memCategories[idx] = updated;

      if (nextName && nextName !== prev.name) {
        this.memTransactions = this.memTransactions.map((tx) =>
          tx.categoryId === id ||
          tx.category.trim().toLowerCase() === prev.name.trim().toLowerCase()
            ? { ...tx, category: nextName }
            : tx
        );
      }

      return updated;
    }

    const current = await CategoryModel.findOne({ _id: id, active: true });
    if (!current) return null;

    const prevName = current.name;
    const updatePayload: Record<string, unknown> = {};
    if (nextName !== undefined) updatePayload.name = nextName;
    if (nextDescription !== undefined) updatePayload.description = nextDescription;
    if (dto.kind !== undefined) updatePayload.kind = dto.kind;
    if (dto.color !== undefined) updatePayload.color = dto.color;
    if (dto.icon !== undefined) updatePayload.icon = dto.icon;

    const updatedDoc = await CategoryModel.findByIdAndUpdate(id, updatePayload, {
      new: true,
    });
    if (!updatedDoc) return null;

    if (nextName && nextName !== prevName) {
      await TransactionModel.updateMany(
        {
          $or: [{ categoryId: id }, { category: prevName }],
        },
        { $set: { category: nextName } }
      );
    }

    return toCategoryDto(updatedDoc);
  }

  async deleteCategory(id: string): Promise<boolean> {
    if (!this.isDbReady()) {
      const cat = this.memCategories.find((c) => c.id === id);
      if (!cat) return false;
      cat.active = false;
      cat.updatedAt = new Date().toISOString();
      return true;
    }
    const doc = await CategoryModel.findByIdAndUpdate(id, { active: false }, { new: true });
    return Boolean(doc);
  }

  // ================= TRANSACTIONS =================
  async getTransactions(): Promise<Transaction[]> {
    if (!this.isDbReady()) {
      return [...this.memTransactions].sort((a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      );
    }
    const docs = await TransactionModel.find().sort({ date: -1, createdAt: -1 }).limit(300);
    return docs.map(toTransactionDto);
  }

  async createTransaction(dto: CreateTransactionDto): Promise<Transaction | { error: string }> {
    if (dto.amount <= 0) {
      return { error: 'El monto debe ser mayor a 0' };
    }

    if (!this.isDbReady()) {
      const account = this.memAccounts.find((a) => a.id === dto.accountId && a.active);
      if (!account) return { error: 'Cuenta no encontrada o inactiva' };

      const now = new Date().toISOString();
      const resolvedTitle = dto.title?.trim() || dto.note?.trim() || dto.category.trim();
      const created: Transaction = {
        id: `tx-${Date.now()}`,
        accountId: account.id,
        type: dto.type,
        amount: dto.amount,
        currency: account.currency,
        title: resolvedTitle,
        category: dto.category.trim(),
        categoryId: dto.categoryId,
        note: dto.note?.trim(),
        date: dto.date,
        createdAt: now,
        updatedAt: now,
      };

      if (account.type === 'credit_card') {
        account.balance += dto.type === 'expense' ? dto.amount : -dto.amount;
      } else {
        account.balance += dto.type === 'income' ? dto.amount : -dto.amount;
      }
      account.updatedAt = now;

      this.memTransactions = [created, ...this.memTransactions];
      return created;
    }

    const account = await AccountModel.findOne({ _id: dto.accountId, active: true });
    if (!account) return { error: 'Cuenta no encontrada o inactiva' };

    const delta =
      account.type === 'credit_card'
        ? dto.type === 'expense'
          ? dto.amount
          : -dto.amount
        : dto.type === 'income'
          ? dto.amount
          : -dto.amount;

    const resolvedTitle = dto.title?.trim() || dto.note?.trim() || dto.category.trim();
    const doc = await TransactionModel.create({
      accountId: String(account._id),
      type: dto.type,
      amount: dto.amount,
      currency: account.currency,
      title: resolvedTitle,
      category: dto.category.trim(),
      categoryId: dto.categoryId,
      note: dto.note?.trim(),
      date: dto.date,
    });

    await AccountModel.findByIdAndUpdate(account._id, { $inc: { balance: delta } });
    return toTransactionDto(doc);
  }

  async updateTransaction(
    id: string,
    dto: UpdateTransactionDto
  ): Promise<Transaction | null> {
    if (!this.isDbReady()) {
      const idx = this.memTransactions.findIndex((tx) => tx.id === id);
      if (idx === -1) return null;
      const updated: Transaction = {
        ...this.memTransactions[idx],
        ...dto,
        updatedAt: new Date().toISOString(),
      };
      this.memTransactions[idx] = updated;
      return updated;
    }

    const doc = await TransactionModel.findByIdAndUpdate(id, dto, { new: true });
    return doc ? toTransactionDto(doc) : null;
  }

  async deleteTransaction(id: string): Promise<boolean> {
    if (!this.isDbReady()) {
      const target = this.memTransactions.find((tx) => tx.id === id);
      if (!target) return false;

      const toDelete = target.transferGroupId
        ? this.memTransactions.filter((t) => t.transferGroupId === target.transferGroupId)
        : [target];

      for (const tx of toDelete) {
        const account = this.memAccounts.find((a) => a.id === tx.accountId);
        if (account) {
          this.revertAccountDelta(account, tx);
          account.updatedAt = new Date().toISOString();
        }
      }

      const idsToRemove = new Set(toDelete.map((t) => t.id));
      this.memTransactions = this.memTransactions.filter((t) => !idsToRemove.has(t.id));
      return true;
    }

    const target = await TransactionModel.findById(id);
    if (!target) return false;

    const toDelete = target.transferGroupId
      ? await TransactionModel.find({ transferGroupId: target.transferGroupId })
      : [target];

    for (const tx of toDelete) {
      const account = await AccountModel.findById(tx.accountId);
      if (account) {
        let delta = 0;
        if (account.type === 'credit_card') {
          if (tx.type === 'expense') delta = -tx.amount;
          else if (tx.type === 'income' || tx.type === 'card_payment') delta = tx.amount;
        } else {
          if (tx.type === 'income' || tx.type === 'transfer_in') delta = -tx.amount;
          else delta = tx.amount;
        }
        await AccountModel.findByIdAndUpdate(account._id, { $inc: { balance: delta } });
      }
    }

    if (target.transferGroupId) {
      await TransactionModel.deleteMany({ transferGroupId: target.transferGroupId });
    } else {
      await TransactionModel.findByIdAndDelete(id);
    }
    return true;
  }

  private revertAccountDelta(account: Account, tx: Transaction): void {
    if (account.type === 'credit_card') {
      if (tx.type === 'expense') account.balance -= tx.amount;
      else if (tx.type === 'income' || tx.type === 'card_payment') account.balance += tx.amount;
    } else {
      if (tx.type === 'income' || tx.type === 'transfer_in') account.balance -= tx.amount;
      else account.balance += tx.amount;
    }
  }

  // ================= TRANSFERS & CARD PAYMENTS =================
  async createTransfer(
    dto: CreateTransferDto
  ): Promise<{ transactions: Transaction[] } | { error: string }> {
    if (dto.fromAccountId === dto.toAccountId) {
      return { error: 'La cuenta de origen y destino deben ser distintas' };
    }
    if (dto.amount <= 0) {
      return { error: 'El monto debe ser mayor a 0' };
    }

    const groupId = `trf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (!this.isDbReady()) {
      const fromAcc = this.memAccounts.find((a) => a.id === dto.fromAccountId && a.active);
      const toAcc = this.memAccounts.find((a) => a.id === dto.toAccountId && a.active);
      if (!fromAcc || !toAcc) return { error: 'Cuenta de origen o destino no encontrada' };

      const targetAmount = dto.targetAmount && dto.targetAmount > 0 ? dto.targetAmount : dto.amount;
      const now = new Date().toISOString();

      const outTx: Transaction = {
        id: `tx-${Date.now()}-out`,
        accountId: fromAcc.id,
        type: 'transfer_out',
        amount: dto.amount,
        currency: fromAcc.currency,
        title: `Envío a ${toAcc.name}`,
        category: 'Transferencia',
        note: dto.note?.trim() || `Transferencia hacia ${toAcc.name}`,
        date: dto.date,
        transferGroupId: groupId,
        counterpartyAccountId: toAcc.id,
        fxRateApplied: dto.fxRateApplied,
        createdAt: now,
        updatedAt: now,
      };

      const inTx: Transaction = {
        id: `tx-${Date.now()}-in`,
        accountId: toAcc.id,
        type: 'transfer_in',
        amount: targetAmount,
        currency: toAcc.currency,
        title: `Ingreso desde ${fromAcc.name}`,
        category: 'Transferencia',
        note: dto.note?.trim() || `Transferencia desde ${fromAcc.name}`,
        date: dto.date,
        transferGroupId: groupId,
        counterpartyAccountId: fromAcc.id,
        fxRateApplied: dto.fxRateApplied,
        createdAt: now,
        updatedAt: now,
      };

      fromAcc.balance -= dto.amount;
      toAcc.balance += targetAmount;
      fromAcc.updatedAt = now;
      toAcc.updatedAt = now;

      this.memTransactions = [inTx, outTx, ...this.memTransactions];
      return { transactions: [outTx, inTx] };
    }

    const fromAcc = await AccountModel.findOne({ _id: dto.fromAccountId, active: true });
    const toAcc = await AccountModel.findOne({ _id: dto.toAccountId, active: true });
    if (!fromAcc || !toAcc) return { error: 'Cuenta de origen o destino no encontrada' };

    const targetAmount = dto.targetAmount && dto.targetAmount > 0 ? dto.targetAmount : dto.amount;

    const [outDoc, inDoc] = await TransactionModel.create([
      {
        accountId: String(fromAcc._id),
        type: 'transfer_out',
        amount: dto.amount,
        currency: fromAcc.currency,
        title: `Envío a ${toAcc.name}`,
        category: 'Transferencia',
        note: dto.note?.trim() || `Transferencia hacia ${toAcc.name}`,
        date: dto.date,
        transferGroupId: groupId,
        counterpartyAccountId: String(toAcc._id),
        fxRateApplied: dto.fxRateApplied,
      },
      {
        accountId: String(toAcc._id),
        type: 'transfer_in',
        amount: targetAmount,
        currency: toAcc.currency,
        title: `Ingreso desde ${fromAcc.name}`,
        category: 'Transferencia',
        note: dto.note?.trim() || `Transferencia desde ${fromAcc.name}`,
        date: dto.date,
        transferGroupId: groupId,
        counterpartyAccountId: String(fromAcc._id),
        fxRateApplied: dto.fxRateApplied,
      },
    ]);

    await AccountModel.findByIdAndUpdate(fromAcc._id, { $inc: { balance: -dto.amount } });
    await AccountModel.findByIdAndUpdate(toAcc._id, { $inc: { balance: targetAmount } });

    return { transactions: [toTransactionDto(outDoc), toTransactionDto(inDoc)] };
  }

  async payCreditCard(
    dto: PayCardDto
  ): Promise<{ transactions: Transaction[] } | { error: string }> {
    if (dto.amount <= 0) return { error: 'El monto debe ser mayor a 0' };

    const groupId = `pay-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (!this.isDbReady()) {
      const card = this.memAccounts.find(
        (a) => a.id === dto.cardAccountId && a.type === 'credit_card' && a.active
      );
      const source = this.memAccounts.find(
        (a) => a.id === dto.fromAccountId && a.type !== 'credit_card' && a.active
      );
      if (!card || !source) return { error: 'Tarjeta o cuenta pagadora no encontrada' };

      const now = new Date().toISOString();
      const sourceTx: Transaction = {
        id: `tx-${Date.now()}-pay-out`,
        accountId: source.id,
        type: 'card_payment',
        amount: dto.amount,
        currency: source.currency,
        title: `Pago de ${card.name}`,
        category: 'Pago de Tarjeta',
        note: dto.note?.trim() || `Pago de ${card.name}`,
        date: dto.date,
        transferGroupId: groupId,
        counterpartyAccountId: card.id,
        createdAt: now,
        updatedAt: now,
      };
      const cardTx: Transaction = {
        id: `tx-${Date.now()}-pay-in`,
        accountId: card.id,
        type: 'card_payment',
        amount: dto.amount,
        currency: card.currency,
        title: `Abonado desde ${source.name}`,
        category: 'Pago de Tarjeta',
        note: dto.note?.trim() || `Abonado desde ${source.name}`,
        date: dto.date,
        transferGroupId: groupId,
        counterpartyAccountId: source.id,
        createdAt: now,
        updatedAt: now,
      };

      source.balance -= dto.amount;
      card.balance = Math.max(0, card.balance - dto.amount);
      source.updatedAt = now;
      card.updatedAt = now;

      this.memTransactions = [cardTx, sourceTx, ...this.memTransactions];
      return { transactions: [sourceTx, cardTx] };
    }

    const card = await AccountModel.findOne({
      _id: dto.cardAccountId,
      type: 'credit_card',
      active: true,
    });
    const source = await AccountModel.findOne({
      _id: dto.fromAccountId,
      type: { $ne: 'credit_card' },
      active: true,
    });
    if (!card || !source) return { error: 'Tarjeta o cuenta pagadora no encontrada' };

    const [sourceDoc, cardDoc] = await TransactionModel.create([
      {
        accountId: String(source._id),
        type: 'card_payment',
        amount: dto.amount,
        currency: source.currency,
        title: `Pago de ${card.name}`,
        category: 'Pago de Tarjeta',
        note: dto.note?.trim() || `Pago de ${card.name}`,
        date: dto.date,
        transferGroupId: groupId,
        counterpartyAccountId: String(card._id),
      },
      {
        accountId: String(card._id),
        type: 'card_payment',
        amount: dto.amount,
        currency: card.currency,
        title: `Abonado desde ${source.name}`,
        category: 'Pago de Tarjeta',
        note: dto.note?.trim() || `Abonado desde ${source.name}`,
        date: dto.date,
        transferGroupId: groupId,
        counterpartyAccountId: String(source._id),
      },
    ]);

    await AccountModel.findByIdAndUpdate(source._id, { $inc: { balance: -dto.amount } });
    const nextCardBalance = Math.max(0, card.balance - dto.amount);
    await AccountModel.findByIdAndUpdate(card._id, { balance: nextCardBalance });

    return { transactions: [toTransactionDto(sourceDoc), toTransactionDto(cardDoc)] };
  }

  // ================= INVESTMENTS =================
  async getInvestmentTrades(): Promise<InvestmentTrade[]> {
    if (!this.isDbReady()) {
      return [...this.memTrades].sort((a, b) => b.date.localeCompare(a.date));
    }
    const docs = await InvestmentTradeModel.find().sort({ date: -1, createdAt: -1 });
    return docs.map(toTradeDto);
  }

  async createInvestmentTrade(
    dto: CreateInvestmentTradeDto
  ): Promise<InvestmentTrade | { error: string }> {
    const intQuantity = Math.trunc(Number(dto.quantity));
    if (!Number.isFinite(intQuantity) || intQuantity <= 0 || dto.unitPrice < 0) {
      return { error: 'La cantidad de nominales debe ser un entero mayor a 0 y el precio válido' };
    }

    const symbol = dto.symbol.trim().toUpperCase();
    const tvSymbol = dto.tvSymbol?.trim() || mapToTradingViewSymbol(symbol);
    const totalAmount = intQuantity * dto.unitPrice + (dto.fees || 0);

    if (!this.isDbReady()) {
      const account = this.memAccounts.find((a) => a.id === dto.accountId && a.active);
      if (!account) return { error: 'Cuenta comitente no encontrada' };

      const now = new Date().toISOString();
      const created: InvestmentTrade = {
        id: `inv-${Date.now()}`,
        ...dto,
        quantity: intQuantity,
        symbol,
        tvSymbol,
        fees: dto.fees || 0,
        createdAt: now,
        updatedAt: now,
      };

      if (dto.deductFromAccount) {
        account.balance += dto.side === 'buy' ? -totalAmount : intQuantity * dto.unitPrice - (dto.fees || 0);
        account.updatedAt = now;
      }

      this.memTrades = [created, ...this.memTrades];
      return created;
    }

    const account = await AccountModel.findOne({ _id: dto.accountId, active: true });
    if (!account) return { error: 'Cuenta comitente no encontrada' };

    const doc = await InvestmentTradeModel.create({
      ...dto,
      quantity: intQuantity,
      symbol,
      tvSymbol,
      fees: dto.fees || 0,
      deductFromAccount: Boolean(dto.deductFromAccount),
    });

    if (dto.deductFromAccount) {
      const cashDelta =
        dto.side === 'buy'
          ? -totalAmount
          : intQuantity * dto.unitPrice - (dto.fees || 0);
      await AccountModel.findByIdAndUpdate(account._id, { $inc: { balance: cashDelta } });
    }

    return toTradeDto(doc);
  }

  async deleteInvestmentTrade(id: string): Promise<boolean> {
    if (!this.isDbReady()) {
      const exists = this.memTrades.some((t) => t.id === id);
      if (!exists) return false;
      this.memTrades = this.memTrades.filter((t) => t.id !== id);
      return true;
    }
    const deleted = await InvestmentTradeModel.findByIdAndDelete(id);
    return Boolean(deleted);
  }

  async getPortfolioPositions(): Promise<InvestmentPosition[]> {
    const [trades, accounts, fx] = await Promise.all([
      this.getInvestmentTrades(),
      this.getAccounts(),
      marketService.getFxRates(),
    ]);

    const accountMap = new Map(accounts.map((a) => [a.id, a]));
    const grouped = new Map<
      string,
      {
        symbol: string;
        tvSymbol: string;
        name: string;
        assetType: InvestmentTrade['assetType'];
        accountId: string;
        currency: CurrencyCode;
        quantity: number;
        costBasis: number;
        firstDate: string;
      }
    >();

    // Process chronologically so weighted average cost is accurate on sells
    const chronological = [...trades].sort((a, b) => a.date.localeCompare(b.date));

    for (const tr of chronological) {
      const key = `${tr.accountId}::${tr.symbol}`;
      const existing = grouped.get(key) ?? {
        symbol: tr.symbol,
        tvSymbol: tr.tvSymbol,
        name: tr.name,
        assetType: tr.assetType,
        accountId: tr.accountId,
        currency: tr.currency,
        quantity: 0,
        costBasis: 0,
        firstDate: tr.date,
      };

      const trQty = Math.trunc(tr.quantity);
      if (trQty <= 0) continue;

      if (tr.side === 'buy') {
        existing.quantity += trQty;
        existing.costBasis += trQty * tr.unitPrice;
      } else {
        const avgCost = existing.quantity > 0 ? existing.costBasis / existing.quantity : 0;
        const soldQty = Math.min(existing.quantity, trQty);
        existing.quantity = Math.max(0, existing.quantity - soldQty);
        existing.costBasis = Math.max(0, existing.costBasis - soldQty * avgCost);
      }

      grouped.set(key, existing);
    }

    const openPositions = Array.from(grouped.values()).filter((p) => p.quantity >= 1);
    const quotes = await marketService.getQuotes(openPositions.map((p) => p.symbol));

    const fxRate = fx.ccl || fx.mep || 1180;

    return Promise.all(
      openPositions.map(async (pos) => {
        const quote = quotes[pos.symbol];
        const intQuantity = Math.trunc(pos.quantity);
        const avgBuyPrice = intQuantity > 0 ? pos.costBasis / intQuantity : 0;
        const currentPrice = quote?.price ?? avgBuyPrice;
        const quoteCurrency = quote?.currency ?? pos.currency;

        const valorActual = currentPrice * intQuantity;
        const costoTotal = avgBuyPrice * intQuantity;
        const unrealizedPnL = valorActual - costoTotal;
        const unrealizedPnLPercent =
          costoTotal === 0 ? 0 : ((valorActual - costoTotal) / costoTotal) * 100;

        const marketValueUsd = convertCurrency(valorActual, quoteCurrency, 'USD', fxRate);
        const costBasisUsd = convertCurrency(costoTotal, pos.currency, 'USD', fxRate);
        const unrealizedPnLUsd = marketValueUsd - costBasisUsd;

        const history = await marketService.getSymbolHistory(
          pos.symbol,
          avgBuyPrice,
          currentPrice,
          pos.firstDate
        );

        return {
          symbol: pos.symbol,
          tvSymbol: pos.tvSymbol,
          name: pos.name,
          assetType: pos.assetType,
          accountId: pos.accountId,
          accountName: accountMap.get(pos.accountId)?.name ?? 'Comitente',
          currency: quoteCurrency,
          quantity: intQuantity,
          avgBuyPrice: Number(avgBuyPrice.toFixed(4)),
          costBasis: Number(costoTotal.toFixed(2)),
          currentPrice: Number(currentPrice.toFixed(4)),
          marketValue: Number(valorActual.toFixed(2)),
          marketValueUsd: Number(marketValueUsd.toFixed(2)),
          costBasisUsd: Number(costBasisUsd.toFixed(2)),
          unrealizedPnL: Number(unrealizedPnL.toFixed(2)),
          unrealizedPnLUsd: Number(unrealizedPnLUsd.toFixed(2)),
          unrealizedPnLPercent: Number(unrealizedPnLPercent.toFixed(2)),
          dayChangePercent: Number((quote?.changePercent ?? 0).toFixed(2)),
          quoteSource: quote?.source ?? 'reference-fallback',
          history,
        };
      })
    );
  }

  // ================= DASHBOARD =================
  async getDashboardSummary(
    displayCurrency: CurrencyCode = 'USD'
  ): Promise<DashboardSummary> {
    const [accounts, positions, fx] = await Promise.all([
      this.getAccounts(),
      this.getPortfolioPositions(),
      marketService.getFxRates(),
    ]);

    const fxRateUsed = fx.mep || 1180;
    const liquidByCurrency: Record<CurrencyCode, number> = { ARS: 0, USD: 0 };
    const creditCardDebtByCurrency: Record<CurrencyCode, number> = { ARS: 0, USD: 0 };

    for (const acc of accounts) {
      if (acc.type === 'credit_card') {
        creditCardDebtByCurrency[acc.currency] += acc.balance;
      } else {
        liquidByCurrency[acc.currency] += acc.balance;
      }
    }

    const liquidBalanceTotal =
      convertCurrency(liquidByCurrency.ARS, 'ARS', displayCurrency, fxRateUsed) +
      convertCurrency(liquidByCurrency.USD, 'USD', displayCurrency, fxRateUsed);

    const creditCardDebtTotal =
      convertCurrency(creditCardDebtByCurrency.ARS, 'ARS', displayCurrency, fxRateUsed) +
      convertCurrency(creditCardDebtByCurrency.USD, 'USD', displayCurrency, fxRateUsed);

    const portfolioValueUsd = positions.reduce((sum, p) => sum + p.marketValueUsd, 0);
    const portfolioCostUsd = positions.reduce((sum, p) => sum + p.costBasisUsd, 0);
    const portfolioPnLUsd = portfolioValueUsd - portfolioCostUsd;
    const portfolioPnLPercent =
      portfolioCostUsd > 0 ? (portfolioPnLUsd / portfolioCostUsd) * 100 : 0;

    const portfolioTotalInDisplay = convertCurrency(
      portfolioValueUsd,
      'USD',
      displayCurrency,
      fxRateUsed
    );

    const netWorthTotal =
      liquidBalanceTotal + portfolioTotalInDisplay - creditCardDebtTotal;

    return {
      displayCurrency,
      fxRateUsed,
      liquidBalanceTotal: Number(liquidBalanceTotal.toFixed(2)),
      liquidByCurrency,
      creditCardDebtTotal: Number(creditCardDebtTotal.toFixed(2)),
      creditCardDebtByCurrency,
      portfolioValueTotal: Number(portfolioTotalInDisplay.toFixed(2)),
      portfolioValueUsd: Number(portfolioValueUsd.toFixed(2)),
      portfolioCostUsd: Number(portfolioCostUsd.toFixed(2)),
      portfolioPnLUsd: Number(portfolioPnLUsd.toFixed(2)),
      portfolioPnLPercent: Number(portfolioPnLPercent.toFixed(2)),
      netWorthTotal: Number(netWorthTotal.toFixed(2)),
    };
  }
}

export const financeService = new FinanceService();
