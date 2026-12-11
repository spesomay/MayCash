import { Router } from 'express';
import {
  getFxRates,
  getMarketQuotes,
  searchMarket,
} from '../controllers/market.controller';

const marketRouter = Router();

marketRouter.get('/search', searchMarket);
marketRouter.get('/quotes', getMarketQuotes);
marketRouter.get('/fx', getFxRates);

export { marketRouter };
