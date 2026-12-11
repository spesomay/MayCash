import { createContext, useContext, useState, type ReactNode } from 'react';
import type { CurrencyCode } from '@maycash/shared';

interface CurrencyContextValue {
  displayCurrency: CurrencyCode;
  setDisplayCurrency: (currency: CurrencyCode) => void;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);
const STORAGE_KEY = 'maycash_display_currency';

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [displayCurrency, setCurrencyState] = useState<CurrencyCode>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'ARS' || saved === 'USD' ? saved : 'USD';
  });

  const setDisplayCurrency = (currency: CurrencyCode) => {
    setCurrencyState(currency);
    localStorage.setItem(STORAGE_KEY, currency);
  };

  return (
    <CurrencyContext.Provider value={{ displayCurrency, setDisplayCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useDisplayCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error('useDisplayCurrency debe usarse dentro de CurrencyProvider');
  }
  return ctx;
}
