import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDatabase } from './config/db';
import { financeService } from './services/finance.service';
import { healthRouter } from './routes/health.routes';
import { financeRouter } from './routes/finance.routes';
import { marketRouter } from './routes/market.routes';

const app = express();

app.use(cors());
app.use(express.json());

let initPromise: Promise<void> | null = null;

export async function ensureAppInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const connected = await connectDatabase();
      if (connected) {
        await financeService.ensureSeedData();
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

app.use(async (_req, _res, next) => {
  try {
    await ensureAppInitialized();
    next();
  } catch (error) {
    next(error);
  }
});

app.use('/health', healthRouter);
app.use('/api', financeRouter);
app.use('/api/market', marketRouter);

export { app };
