import type { Request, Response } from 'express';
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
  InvestmentPosition,
  InvestmentTrade,
  PayCardDto,
  Transaction,
  UpdateAccountDto,
  UpdateCategoryDto,
  UpdateTransactionDto,
} from '@maycash/shared';
import { financeService } from '../services/finance.service';

function handleError(res: Response, error: unknown, fallback = 'Error interno'): void {
  const message = error instanceof Error ? error.message : fallback;
  res.status(500).json({ ok: false, error: message });
}

export async function getDashboard(
  req: Request,
  res: Response<ApiResponse<DashboardSummary>>
): Promise<void> {
  try {
    const currency = req.query.displayCurrency === 'ARS' ? 'ARS' : 'USD';
    const data = await financeService.getDashboardSummary(currency as CurrencyCode);
    res.status(200).json({ ok: true, data });
  } catch (error) {
    handleError(res, error);
  }
}

export async function getAccounts(
  _req: Request,
  res: Response<ApiResponse<Account[]>>
): Promise<void> {
  try {
    const data = await financeService.getAccounts();
    res.status(200).json({ ok: true, data });
  } catch (error) {
    handleError(res, error);
  }
}

export async function createAccount(
  req: Request<Record<string, string>, ApiResponse<Account>, CreateAccountDto>,
  res: Response<ApiResponse<Account>>
): Promise<void> {
  try {
    const { name, type, currency, balance, institution, color } = req.body;
    if (!name || !type || !currency) {
      res.status(400).json({
        ok: false,
        error: 'Faltan campos obligatorios (name, type, currency)',
      });
      return;
    }
    const created = await financeService.createAccount({
      name,
      type,
      currency,
      balance: Number(balance ?? 0),
      institution,
      color,
    });
    res.status(201).json({ ok: true, data: created });
  } catch (error) {
    handleError(res, error);
  }
}

export async function updateAccount(
  req: Request<{ id: string }, ApiResponse<Account>, UpdateAccountDto>,
  res: Response<ApiResponse<Account>>
): Promise<void> {
  try {
    const updated = await financeService.updateAccount(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Cuenta no encontrada' });
      return;
    }
    res.status(200).json({ ok: true, data: updated });
  } catch (error) {
    handleError(res, error);
  }
}

export async function deleteAccount(
  req: Request<{ id: string }, ApiResponse<{ deleted: true }>>,
  res: Response<ApiResponse<{ deleted: true }>>
): Promise<void> {
  try {
    const ok = await financeService.deleteAccount(req.params.id);
    if (!ok) {
      res.status(404).json({ ok: false, error: 'Cuenta no encontrada' });
      return;
    }
    res.status(200).json({ ok: true, data: { deleted: true } });
  } catch (error) {
    handleError(res, error);
  }
}

export async function getCategories(
  _req: Request,
  res: Response<ApiResponse<Category[]>>
): Promise<void> {
  try {
    const data = await financeService.getCategories();
    res.status(200).json({ ok: true, data });
  } catch (error) {
    handleError(res, error);
  }
}

export async function getCategorySections(
  req: Request,
  res: Response<ApiResponse<CategorySectionSummary[]>>
): Promise<void> {
  try {
    const currency = req.query.displayCurrency === 'ARS' ? 'ARS' : 'USD';
    const data = await financeService.getCategorySections(currency as CurrencyCode);
    res.status(200).json({ ok: true, data });
  } catch (error) {
    handleError(res, error);
  }
}

export async function createCategory(
  req: Request<Record<string, string>, ApiResponse<Category>, CreateCategoryDto>,
  res: Response<ApiResponse<Category>>
): Promise<void> {
  try {
    const { name, description, kind, icon, color } = req.body;
    if (!name || !kind) {
      res.status(400).json({ ok: false, error: 'Faltan name y kind' });
      return;
    }
    const created = await financeService.createCategory({
      name,
      description,
      kind,
      icon: icon || 'tag',
      color: color || '#6366f1',
    });
    res.status(201).json({ ok: true, data: created });
  } catch (error) {
    handleError(res, error);
  }
}

export async function updateCategory(
  req: Request<{ id: string }, ApiResponse<Category>, UpdateCategoryDto>,
  res: Response<ApiResponse<Category>>
): Promise<void> {
  try {
    const result = await financeService.updateCategory(req.params.id, req.body);
    if (!result) {
      res.status(404).json({ ok: false, error: 'Sección no encontrada' });
      return;
    }
    if ('error' in result) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.status(200).json({ ok: true, data: result });
  } catch (error) {
    handleError(res, error);
  }
}

export async function deleteCategory(
  req: Request<{ id: string }, ApiResponse<{ deleted: true }>>,
  res: Response<ApiResponse<{ deleted: true }>>
): Promise<void> {
  try {
    const ok = await financeService.deleteCategory(req.params.id);
    if (!ok) {
      res.status(404).json({ ok: false, error: 'Categoría no encontrada' });
      return;
    }
    res.status(200).json({ ok: true, data: { deleted: true } });
  } catch (error) {
    handleError(res, error);
  }
}

export async function getTransactions(
  _req: Request,
  res: Response<ApiResponse<Transaction[]>>
): Promise<void> {
  try {
    const data = await financeService.getTransactions();
    res.status(200).json({ ok: true, data });
  } catch (error) {
    handleError(res, error);
  }
}

export async function createTransaction(
  req: Request<Record<string, string>, ApiResponse<Transaction>, CreateTransactionDto>,
  res: Response<ApiResponse<Transaction>>
): Promise<void> {
  try {
    const { accountId, type, amount, title, category, categoryId, note, date } = req.body;
    if (!accountId || !type || typeof amount !== 'number' || !category || !date) {
      res.status(400).json({
        ok: false,
        error: 'Faltan campos obligatorios (accountId, type, amount, category, date)',
      });
      return;
    }

    const result = await financeService.createTransaction({
      accountId,
      type,
      amount,
      title,
      category,
      categoryId,
      note,
      date,
    });

    if ('error' in result) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }

    res.status(201).json({ ok: true, data: result });
  } catch (error) {
    handleError(res, error);
  }
}

export async function updateTransaction(
  req: Request<{ id: string }, ApiResponse<Transaction>, UpdateTransactionDto>,
  res: Response<ApiResponse<Transaction>>
): Promise<void> {
  try {
    const updated = await financeService.updateTransaction(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Movimiento no encontrado' });
      return;
    }
    res.status(200).json({ ok: true, data: updated });
  } catch (error) {
    handleError(res, error);
  }
}

export async function deleteTransaction(
  req: Request<{ id: string }, ApiResponse<{ deleted: true }>>,
  res: Response<ApiResponse<{ deleted: true }>>
): Promise<void> {
  try {
    const deleted = await financeService.deleteTransaction(req.params.id);
    if (!deleted) {
      res.status(404).json({ ok: false, error: 'Movimiento no encontrado' });
      return;
    }
    res.status(200).json({ ok: true, data: { deleted: true } });
  } catch (error) {
    handleError(res, error);
  }
}

export async function createTransfer(
  req: Request<Record<string, string>, ApiResponse<{ transactions: Transaction[] }>, CreateTransferDto>,
  res: Response<ApiResponse<{ transactions: Transaction[] }>>
): Promise<void> {
  try {
    const { fromAccountId, toAccountId, amount, targetAmount, fxRateApplied, note, date } =
      req.body;
    if (!fromAccountId || !toAccountId || typeof amount !== 'number' || !date) {
      res.status(400).json({ ok: false, error: 'Faltan campos obligatorios en transferencia' });
      return;
    }

    const result = await financeService.createTransfer({
      fromAccountId,
      toAccountId,
      amount,
      targetAmount,
      fxRateApplied,
      note,
      date,
    });

    if ('error' in result) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }

    res.status(201).json({ ok: true, data: result });
  } catch (error) {
    handleError(res, error);
  }
}

export async function payCreditCard(
  req: Request<Record<string, string>, ApiResponse<{ transactions: Transaction[] }>, PayCardDto>,
  res: Response<ApiResponse<{ transactions: Transaction[] }>>
): Promise<void> {
  try {
    const { cardAccountId, fromAccountId, amount, fxRateApplied, note, date } = req.body;
    if (!cardAccountId || !fromAccountId || typeof amount !== 'number' || !date) {
      res.status(400).json({ ok: false, error: 'Faltan campos obligatorios para pagar tarjeta' });
      return;
    }

    const result = await financeService.payCreditCard({
      cardAccountId,
      fromAccountId,
      amount,
      fxRateApplied,
      note,
      date,
    });

    if ('error' in result) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }

    res.status(201).json({ ok: true, data: result });
  } catch (error) {
    handleError(res, error);
  }
}

export async function getPortfolio(
  _req: Request,
  res: Response<ApiResponse<InvestmentPosition[]>>
): Promise<void> {
  try {
    const data = await financeService.getPortfolioPositions();
    res.status(200).json({ ok: true, data });
  } catch (error) {
    handleError(res, error);
  }
}

export async function getInvestmentTrades(
  _req: Request,
  res: Response<ApiResponse<InvestmentTrade[]>>
): Promise<void> {
  try {
    const data = await financeService.getInvestmentTrades();
    res.status(200).json({ ok: true, data });
  } catch (error) {
    handleError(res, error);
  }
}

export async function createInvestmentTrade(
  req: Request<Record<string, string>, ApiResponse<InvestmentTrade>, CreateInvestmentTradeDto>,
  res: Response<ApiResponse<InvestmentTrade>>
): Promise<void> {
  try {
    const body = req.body;
    if (!body.accountId || !body.symbol || !body.side || !body.quantity || !body.date) {
      res.status(400).json({
        ok: false,
        error: 'Faltan campos obligatorios (accountId, symbol, side, quantity, date)',
      });
      return;
    }

    const result = await financeService.createInvestmentTrade(body);
    if ('error' in result) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }

    res.status(201).json({ ok: true, data: result });
  } catch (error) {
    handleError(res, error);
  }
}

export async function deleteInvestmentTrade(
  req: Request<{ id: string }, ApiResponse<{ deleted: true }>>,
  res: Response<ApiResponse<{ deleted: true }>>
): Promise<void> {
  try {
    const ok = await financeService.deleteInvestmentTrade(req.params.id);
    if (!ok) {
      res.status(404).json({ ok: false, error: 'Operación no encontrada' });
      return;
    }
    res.status(200).json({ ok: true, data: { deleted: true } });
  } catch (error) {
    handleError(res, error);
  }
}
