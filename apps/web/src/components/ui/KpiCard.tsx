import type { ReactNode } from 'react';
import styles from './KpiCard.module.css';

interface KpiCardProps {
  label: string;
  value: string;
  subtext?: string;
  tone?: 'default' | 'positive' | 'negative';
  highlight?: boolean;
  icon?: ReactNode;
}

export function KpiCard({
  label,
  value,
  subtext,
  tone = 'default',
  highlight = false,
  icon,
}: KpiCardProps) {
  const toneClass =
    tone === 'positive'
      ? styles.positive
      : tone === 'negative'
        ? styles.negative
        : '';

  return (
    <article className={`${styles.card} ${highlight ? styles.cardHighlight : ''}`}>
      <div className={styles.topRow}>
        <span className={styles.label}>{label}</span>
        {icon ? <div className={styles.iconBox}>{icon}</div> : null}
      </div>
      <p className={`${styles.value} tabular ${toneClass}`}>{value}</p>
      {subtext ? <p className={styles.subtext}>{subtext}</p> : null}
    </article>
  );
}
