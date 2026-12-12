import { Router } from 'express';
import {
  createAccount,
  createCategory,
  createInvestmentTrade,
  createTransaction,
  createTransfer,
  deleteAccount,
  deleteCategory,
  deleteInvestmentTrade,
  deleteTransaction,
  getAccounts,
  getCategories,
  getCategorySections,
  getDashboard,
  getInvestmentTrades,
  getPortfolio,
  getTransactions,
  payCreditCard,
  updateAccount,
  updateCategory,
  updateTransaction,
} from '../controllers/finance.controller';

const financeRouter = Router();

financeRouter.get('/dashboard', getDashboard);

financeRouter.get('/accounts', getAccounts);
financeRouter.post('/accounts', createAccount);
financeRouter.patch('/accounts/:id', updateAccount);
financeRouter.delete('/accounts/:id', deleteAccount);

financeRouter.get('/categories', getCategories);
financeRouter.get('/categories/sections', getCategorySections);
financeRouter.post('/categories', createCategory);
financeRouter.patch('/categories/:id', updateCategory);
financeRouter.delete('/categories/:id', deleteCategory);

financeRouter.get('/transactions', getTransactions);
financeRouter.post('/transactions', createTransaction);
financeRouter.patch('/transactions/:id', updateTransaction);
financeRouter.delete('/transactions/:id', deleteTransaction);

financeRouter.post('/transfers', createTransfer);
financeRouter.post('/credit-cards/pay', payCreditCard);

financeRouter.get('/investments/portfolio', getPortfolio);
financeRouter.get('/investments/trades', getInvestmentTrades);
financeRouter.post('/investments/trades', createInvestmentTrade);
financeRouter.delete('/investments/trades/:id', deleteInvestmentTrade);

export { financeRouter };
