import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import styles from './TradingViewWidget.module.css';

interface TradingViewWidgetProps {
  tvSymbol: string;
}

export function TradingViewWidget({ tvSymbol }: TradingViewWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';
    const widgetDiv = document.createElement('div');
    widgetDiv.className = 'tradingview-widget-container__widget';
    widgetDiv.style.height = '100%';
    widgetDiv.style.width = '100%';

    const script = document.createElement('script');
    script.src =
      'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: tvSymbol,
      interval: 'D',
      timezone: 'America/Argentina/Buenos_Aires',
      theme: theme === 'dark' ? 'dark' : 'light',
      style: '1',
      locale: 'es',
      allow_symbol_change: true,
      calendar: false,
      hide_top_toolbar: false,
      save_image: false,
      support_host: 'https://www.tradingview.com',
    });

    container.appendChild(widgetDiv);
    container.appendChild(script);

    return () => {
      container.innerHTML = '';
    };
  }, [tvSymbol, theme]);

  return (
    <div className={styles.wrapper}>
      <div ref={containerRef} className={styles.widgetRoot} />
    </div>
  );
}
