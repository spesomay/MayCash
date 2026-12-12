import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { getUsMarketStatus } from '../../utils/marketHours';
import styles from './MarketStatusBanner.module.css';

export function MarketStatusBanner() {
  const [status, setStatus] = useState(() => getUsMarketStatus());

  useEffect(() => {
    const id = setInterval(() => {
      setStatus(getUsMarketStatus());
    }, 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className={`${styles.banner} ${
        status.isOpen ? styles.bannerOpen : styles.bannerClosed
      }`}
      role="status"
      aria-live="polite"
    >
      <div className={styles.left}>
        <span
          className={`${styles.dot} ${status.isOpen ? styles.dotOpen : styles.dotClosed}`}
        />
        <div className={styles.textGroup}>
          <p className={styles.headline}>{status.headline}</p>
          <p className={styles.detail}>{status.detail}</p>
        </div>
      </div>

      <div className={styles.clockBadge}>
        <Clock size={14} />
        <span className="tabular">
          NY: {status.nyDayLabel} {status.nyTimeLabel}
        </span>
      </div>
    </div>
  );
}
