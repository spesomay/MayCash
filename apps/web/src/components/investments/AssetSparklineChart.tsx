import type { CurrencyCode, PricePoint } from '@maycash/shared';
import { formatMoney } from '../../utils/format';
import styles from './AssetSparklineChart.module.css';

interface AssetSparklineChartProps {
  symbol: string;
  currency: CurrencyCode;
  history: PricePoint[];
  avgBuyPrice: number;
  currentPrice: number;
  isPositive: boolean;
}

export function AssetSparklineChart({
  symbol,
  currency,
  history,
  avgBuyPrice,
  currentPrice,
  isPositive,
}: AssetSparklineChartProps) {
  const safePoints: PricePoint[] =
    history.length >= 2
      ? history
      : [
          { date: 'Compra', price: avgBuyPrice },
          { date: 'Actual', price: currentPrice },
        ];

  const width = 240;
  const height = 54;
  const padX = 4;
  const padY = 6;

  const prices = safePoints.map((p) => p.price);
  const minVal = Math.min(...prices);
  const maxVal = Math.max(...prices);
  const span = maxVal - minVal || 1;

  const coords = safePoints.map((pt, index) => {
    const x =
      padX + (index / Math.max(1, safePoints.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((pt.price - minVal) / span) * (height - padY * 2);
    return { x, y, ...pt };
  });

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const firstCoord = coords[0];
  const lastCoord = coords[coords.length - 1];
  const areaPoints = `${firstCoord.x.toFixed(1)},${height} ${polylinePoints} ${lastCoord.x.toFixed(1)},${height}`;

  return (
    <div className={styles.container} aria-label={`Evolución de ${symbol}`}>
      <div className={styles.headerRow}>
        <span>Evolución {symbol}</span>
        <span className="tabular">
          {safePoints[0].date} → {safePoints[safePoints.length - 1].date}
        </span>
      </div>

      <svg
        className={styles.svg}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
      >
        <polygon
          points={areaPoints}
          className={isPositive ? styles.areaPositive : styles.areaNegative}
        />
        <polyline
          points={polylinePoints}
          className={isPositive ? styles.linePositive : styles.lineNegative}
        />
        <circle
          cx={lastCoord.x}
          cy={lastCoord.y}
          r={3.2}
          className={isPositive ? styles.endDotPositive : styles.endDotNegative}
        />
      </svg>

      <div className={styles.footerRow}>
        <span className="tabular">Mín: {formatMoney(minVal, currency)}</span>
        <span className="tabular">Máx: {formatMoney(maxVal, currency)}</span>
      </div>
    </div>
  );
}
