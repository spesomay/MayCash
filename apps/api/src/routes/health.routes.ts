import { Router, type Request, type Response } from 'express';
import type { ApiResponse, HealthStatus } from '@maycash/shared';
import { getDatabaseMode } from '../config/db';

const healthRouter = Router();

healthRouter.get('/', (_req: Request, res: Response<ApiResponse<HealthStatus>>) => {
  const payload: HealthStatus = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV ?? 'development',
    database: getDatabaseMode(),
  };

  res.status(200).json({
    ok: true,
    data: payload,
  });
});

export { healthRouter };
