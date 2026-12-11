import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDatabase } from './config/db';
import { financeService } from './services/finance.service';
import { healthRouter } from './routes/health.routes';
import { financeRouter } from './routes/finance.routes';
import { marketRouter } from './routes/market.routes';

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(cors());
app.use(express.json());

app.use('/health', healthRouter);
app.use('/api', financeRouter);
app.use('/api/market', marketRouter);

async function bootstrap(): Promise<void> {
  const connected = await connectDatabase();
  if (connected) {
    await financeService.ensureSeedData();
  }

  app.listen(PORT, () => {
    console.log(`[MayCash API] Corriendo en http://localhost:${PORT}`);
  });
}

void bootstrap();
