import type { Request, Response } from 'express';
import type {
  ApiResponse,
  FxRates,
  MarketQuote,
  MarketSearchResult,
} from '@maycash/shared';
import { marketService } from '../services/market.service';

export async function searchMarket(
  req: Request,
  res: Response<ApiResponse<MarketSearchResult[]>>
): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const data = await marketService.searchTickers(q);
    res.status(200).json({ ok: true, data });
  } catch (error) {
    res.status(500).json({
      ok: false,
      error: error instanceof Error ? error.message : 'Error buscando activos',
    });
  }
}

export async function getMarketQuotes(
  req: Request,
  res: Response<ApiResponse<Record<string, MarketQuote>>>
): Promise<void> {
  try {
    const raw = typeof req.query.symbols === 'string' ? req.query.symbols : '';
    const symbols = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const data = await marketService.getQuotes(symbols);
    res.status(200).json({ ok: true, data });
  } catch (error) {
    res.status(500).json({
      ok: false,
      error: error instanceof Error ? error.message : 'Error obteniendo cotizaciones',
    });
  }
}

export async function getFxRates(
  _req: Request,
  res: Response<ApiResponse<FxRates>>
): Promise<void> {
  try {
    const data = await marketService.getFxRates();
    res.status(200).json({ ok: true, data });
  } catch (error) {
    res.status(500).json({
      ok: false,
      error: error instanceof Error ? error.message : 'Error obteniendo tipo de cambio',
    });
  }
}
