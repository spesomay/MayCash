import YahooFinance from 'yahoo-finance2';
import type {
  AssetType,
  CurrencyCode,
  FxRates,
  MarketQuote,
  MarketSearchResult,
  PricePoint,
} from '@maycash/shared';

const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

interface CachedItem<T> {
  value: T;
  expiresAt: number;
}

const QUOTE_TTL_MS = 90_000;
const HISTORY_TTL_MS = 10 * 60_000;
const FX_TTL_MS = 5 * 60_000;

const quoteCache = new Map<string, CachedItem<MarketQuote>>();
const historyCache = new Map<string, CachedItem<PricePoint[]>>();
let fxCache: CachedItem<FxRates> | null = null;

const POPULAR_CATALOG: MarketSearchResult[] = [
  { symbol: 'SPY', tvSymbol: 'AMEX:SPY', name: 'SPDR S&P 500 ETF Trust', exchange: 'NYSE ARCA', assetType: 'etf', currency: 'USD' },
  { symbol: 'QQQ', tvSymbol: 'NASDAQ:QQQ', name: 'Invesco QQQ Trust (Nasdaq 100)', exchange: 'NASDAQ', assetType: 'etf', currency: 'USD' },
  { symbol: 'AAPL', tvSymbol: 'NASDAQ:AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', assetType: 'stock', currency: 'USD' },
  { symbol: 'NVDA', tvSymbol: 'NASDAQ:NVDA', name: 'NVIDIA Corporation', exchange: 'NASDAQ', assetType: 'stock', currency: 'USD' },
  { symbol: 'MSFT', tvSymbol: 'NASDAQ:MSFT', name: 'Microsoft Corporation', exchange: 'NASDAQ', assetType: 'stock', currency: 'USD' },
  { symbol: 'MELI', tvSymbol: 'NASDAQ:MELI', name: 'MercadoLibre, Inc.', exchange: 'NASDAQ', assetType: 'stock', currency: 'USD' },
  { symbol: 'AMZN', tvSymbol: 'NASDAQ:AMZN', name: 'Amazon.com, Inc.', exchange: 'NASDAQ', assetType: 'stock', currency: 'USD' },
  { symbol: 'TSLA', tvSymbol: 'NASDAQ:TSLA', name: 'Tesla, Inc.', exchange: 'NASDAQ', assetType: 'stock', currency: 'USD' },
  { symbol: 'SPY.BA', tvSymbol: 'BCBA:SPY', name: 'CEDEAR SPDR S&P 500 (BYMA)', exchange: 'BCBA', assetType: 'cedear', currency: 'ARS' },
  { symbol: 'AAPL.BA', tvSymbol: 'BCBA:AAPL', name: 'CEDEAR Apple Inc. (BYMA)', exchange: 'BCBA', assetType: 'cedear', currency: 'ARS' },
  { symbol: 'NVDA.BA', tvSymbol: 'BCBA:NVDA', name: 'CEDEAR NVIDIA Corp. (BYMA)', exchange: 'BCBA', assetType: 'cedear', currency: 'ARS' },
  { symbol: 'MELI.BA', tvSymbol: 'BCBA:MELI', name: 'CEDEAR MercadoLibre (BYMA)', exchange: 'BCBA', assetType: 'cedear', currency: 'ARS' },
  { symbol: 'GGAL.BA', tvSymbol: 'BCBA:GGAL', name: 'Grupo Financiero Galicia (BYMA)', exchange: 'BCBA', assetType: 'stock', currency: 'ARS' },
  { symbol: 'BTC-USD', tvSymbol: 'BINANCE:BTCUSDT', name: 'Bitcoin USD', exchange: 'CRYPTO', assetType: 'crypto', currency: 'USD' },
];

const FALLBACK_PRICES: Record<string, { price: number; previousClose: number; currency: CurrencyCode }> = {
  SPY: { price: 598.4, previousClose: 595.1, currency: 'USD' },
  QQQ: { price: 518.2, previousClose: 514.8, currency: 'USD' },
  AAPL: { price: 242.6, previousClose: 240.9, currency: 'USD' },
  NVDA: { price: 141.5, previousClose: 138.9, currency: 'USD' },
  MSFT: { price: 444.3, previousClose: 441.2, currency: 'USD' },
  MELI: { price: 1965.0, previousClose: 1942.0, currency: 'USD' },
  AMZN: { price: 223.4, previousClose: 221.1, currency: 'USD' },
  TSLA: { price: 389.2, previousClose: 384.0, currency: 'USD' },
  'SPY.BA': { price: 35600, previousClose: 35200, currency: 'ARS' },
  'AAPL.BA': { price: 29100, previousClose: 28850, currency: 'ARS' },
  'NVDA.BA': { price: 7100, previousClose: 6950, currency: 'ARS' },
  'MELI.BA': { price: 39200, previousClose: 38800, currency: 'ARS' },
  'GGAL.BA': { price: 7850, previousClose: 7740, currency: 'ARS' },
  'BTC-USD': { price: 98500, previousClose: 97200, currency: 'USD' },
};

export function mapToTradingViewSymbol(symbol: string, exchange?: string): string {
  const upper = symbol.toUpperCase();
  const known = POPULAR_CATALOG.find((item) => item.symbol === upper);
  if (known) return known.tvSymbol;

  if (upper.endsWith('.BA')) {
    return `BCBA:${upper.replace('.BA', '')}`;
  }
  if (upper.endsWith('-USD')) {
    return `COINBASE:${upper.replace('-USD', 'USD')}`;
  }

  const ex = (exchange ?? '').toUpperCase();
  if (ex.includes('NAS') || ex === 'NMS' || ex === 'NGM') return `NASDAQ:${upper}`;
  if (ex.includes('NYQ') || ex.includes('NYSE')) return `NYSE:${upper}`;
  if (ex.includes('PCX') || ex.includes('ARCA') || ex.includes('ASE')) return `AMEX:${upper}`;

  return upper;
}

function inferAssetType(symbol: string, quoteType?: string): AssetType {
  if (symbol.toUpperCase().endsWith('.BA')) return 'cedear';
  const qt = (quoteType ?? '').toUpperCase();
  if (qt === 'ETF') return 'etf';
  if (qt === 'CRYPTOCURRENCY') return 'crypto';
  return 'stock';
}

class MarketService {
  async getFxRates(): Promise<FxRates> {
    if (fxCache && fxCache.expiresAt > Date.now()) {
      return fxCache.value;
    }

    try {
      const response = await fetch('https://dolarapi.com/v1/dolares', {
        signal: AbortSignal.timeout(4000),
      });

      if (response.ok) {
        const items = (await response.json()) as Array<{
          casa?: string;
          venta?: number;
        }>;
        const mep = items.find((i) => i.casa === 'bolsa')?.venta ?? 1180;
        const ccl = items.find((i) => i.casa === 'contadoconliqui')?.venta ?? 1200;
        const oficial = items.find((i) => i.casa === 'oficial')?.venta ?? 1030;

        const value: FxRates = {
          mep,
          ccl,
          oficial,
          updatedAt: new Date().toISOString(),
          source: 'dolarapi',
        };
        fxCache = { value, expiresAt: Date.now() + FX_TTL_MS };
        return value;
      }
    } catch {
      // Fallback below
    }

    const fallback: FxRates = {
      mep: 1180,
      ccl: 1200,
      oficial: 1030,
      updatedAt: new Date().toISOString(),
      source: 'reference-fallback',
    };
    fxCache = { value: fallback, expiresAt: Date.now() + 60_000 };
    return fallback;
  }

  async searchTickers(query: string): Promise<MarketSearchResult[]> {
    const clean = query.trim();
    if (!clean) {
      return POPULAR_CATALOG.slice(0, 10);
    }

    const lower = clean.toLowerCase();
    const localMatches = POPULAR_CATALOG.filter(
      (item) =>
        item.symbol.toLowerCase().includes(lower) ||
        item.name.toLowerCase().includes(lower)
    );

    try {
      const res = await yahooFinance.search(clean, { quotesCount: 8, newsCount: 0 });
      const remoteMatches: MarketSearchResult[] = (res.quotes ?? [])
        .filter((q): q is typeof q & { symbol: string } => 'symbol' in q && Boolean(q.symbol))
        .slice(0, 8)
        .map((q) => {
          const symbol = q.symbol.toUpperCase();
          const exchange = 'exchange' in q && q.exchange ? String(q.exchange) : 'US';
          const quoteType = 'quoteType' in q && q.quoteType ? String(q.quoteType) : undefined;
          const currency: CurrencyCode = symbol.endsWith('.BA') ? 'ARS' : 'USD';
          return {
            symbol,
            tvSymbol: mapToTradingViewSymbol(symbol, exchange),
            name: String(
              ('shortname' in q && q.shortname) ||
                ('longname' in q && q.longname) ||
                symbol
            ),
            exchange,
            assetType: inferAssetType(symbol, quoteType),
            currency,
          };
        });

      const merged = [...localMatches];
      for (const item of remoteMatches) {
        if (!merged.some((existing) => existing.symbol === item.symbol)) {
          merged.push(item);
        }
      }
      return merged.slice(0, 10);
    } catch {
      return localMatches;
    }
  }

  async getQuote(rawSymbol: string): Promise<MarketQuote> {
    const symbol = rawSymbol.trim().toUpperCase();
    const cached = quoteCache.get(symbol);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    try {
      const q = await yahooFinance.quote(symbol);
      const price = q?.regularMarketPrice;
      if (typeof price === 'number' && Number.isFinite(price)) {
        const previousClose =
          typeof q.regularMarketPreviousClose === 'number'
            ? q.regularMarketPreviousClose
            : price;
        const change = price - previousClose;
        const changePercent =
          previousClose > 0 ? (change / previousClose) * 100 : 0;
        const currency: CurrencyCode =
          q.currency?.toUpperCase() === 'ARS' || symbol.endsWith('.BA')
            ? 'ARS'
            : 'USD';

        const result: MarketQuote = {
          symbol,
          price,
          previousClose,
          change,
          changePercent,
          currency,
          updatedAt: new Date().toISOString(),
          source: 'yahoo-finance',
        };
        quoteCache.set(symbol, { value: result, expiresAt: Date.now() + QUOTE_TTL_MS });
        return result;
      }
    } catch {
      // Fall through to Finnhub or reference fallback
    }

    const finnhubKey = process.env.FINNHUB_API_KEY?.trim();
    if (finnhubKey && !symbol.endsWith('.BA')) {
      try {
        const resp = await fetch(
          `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${finnhubKey}`,
          { signal: AbortSignal.timeout(4000) }
        );
        if (resp.ok) {
          const data = (await resp.json()) as {
            c?: number;
            pc?: number;
            d?: number;
            dp?: number;
          };
          if (typeof data.c === 'number' && data.c > 0) {
            const previousClose = data.pc ?? data.c;
            const result: MarketQuote = {
              symbol,
              price: data.c,
              previousClose,
              change: data.d ?? data.c - previousClose,
              changePercent: data.dp ?? 0,
              currency: 'USD',
              updatedAt: new Date().toISOString(),
              source: 'finnhub',
            };
            quoteCache.set(symbol, { value: result, expiresAt: Date.now() + QUOTE_TTL_MS });
            return result;
          }
        }
      } catch {
        // Fallback below
      }
    }

    const ref = FALLBACK_PRICES[symbol] ?? {
      price: 100,
      previousClose: 100,
      currency: symbol.endsWith('.BA') ? 'ARS' : 'USD',
    };
    const change = ref.price - ref.previousClose;
    const fallback: MarketQuote = {
      symbol,
      price: ref.price,
      previousClose: ref.previousClose,
      change,
      changePercent: ref.previousClose > 0 ? (change / ref.previousClose) * 100 : 0,
      currency: ref.currency,
      updatedAt: new Date().toISOString(),
      source: 'reference-fallback',
    };
    quoteCache.set(symbol, { value: fallback, expiresAt: Date.now() + 30_000 });
    return fallback;
  }

  async getQuotes(symbols: string[]): Promise<Record<string, MarketQuote>> {
    const unique = Array.from(
      new Set(symbols.map((s) => s.trim().toUpperCase()).filter(Boolean))
    );
    const entries = await Promise.all(
      unique.map(async (symbol) => [symbol, await this.getQuote(symbol)] as const)
    );
    return Object.fromEntries(entries);
  }

  async getSymbolHistory(
    rawSymbol: string,
    fallbackStartPrice: number,
    fallbackEndPrice: number,
    startDate?: string
  ): Promise<PricePoint[]> {
    const symbol = rawSymbol.trim().toUpperCase();
    const cached = historyCache.get(symbol);
    if (cached && cached.expiresAt > Date.now() && cached.value.length >= 2) {
      return cached.value;
    }

    try {
      const period1 = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000);
      const chart = await yahooFinance.chart(symbol, {
        period1,
        interval: '1d',
      });
      const points: PricePoint[] = (chart.quotes ?? [])
        .filter(
          (q) =>
            q.date instanceof Date &&
            typeof q.close === 'number' &&
            Number.isFinite(q.close)
        )
        .map((q) => ({
          date: q.date.toISOString().slice(0, 10),
          price: Number((q.close as number).toFixed(2)),
        }));

      if (points.length >= 2) {
        historyCache.set(symbol, {
          value: points,
          expiresAt: Date.now() + HISTORY_TTL_MS,
        });
        return points;
      }
    } catch {
      // Fall back to coherent series from buy price to current price
    }

    return buildCoherentSeries(fallbackStartPrice, fallbackEndPrice, startDate);
  }
}

function buildCoherentSeries(
  startPrice: number,
  endPrice: number,
  startDate?: string
): PricePoint[] {
  const steps = 10;
  const startMs = startDate ? Date.parse(startDate) : Date.now() - 30 * 24 * 60 * 60 * 1000;
  const validStartMs = Number.isFinite(startMs)
    ? startMs
    : Date.now() - 30 * 24 * 60 * 60 * 1000;
  const endMs = Date.now();
  const span = Math.max(24 * 60 * 60 * 1000, endMs - validStartMs);

  const safeStart = startPrice > 0 ? startPrice : endPrice;
  const safeEnd = endPrice > 0 ? endPrice : safeStart;
  const delta = safeEnd - safeStart;
  const points: PricePoint[] = [];

  for (let i = 0; i < steps; i++) {
    const ratio = i / (steps - 1);
    const wave =
      i === 0 || i === steps - 1
        ? 0
        : Math.sin(ratio * Math.PI * 2) * Math.abs(delta) * 0.14;
    const price = Math.max(0.01, safeStart + delta * ratio + wave);
    const pointDate = new Date(validStartMs + span * ratio).toISOString().slice(0, 10);
    points.push({
      date: pointDate,
      price: Number(price.toFixed(2)),
    });
  }

  return points;
}

export const marketService = new MarketService();
