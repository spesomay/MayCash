import type { AccountType, CurrencyCode } from '@maycash/shared';

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: currency === 'USD' ? 2 : 0,
    maximumFractionDigits: currency === 'USD' ? 2 : 0,
  }).format(amount);

  return currency === 'USD' ? `US$ ${formatted}` : `$ ${formatted}`;
}

export function formatSignedMoney(amount: number, currency: CurrencyCode): string {
  const prefix = amount > 0 ? '+' : amount < 0 ? '-' : '';
  return `${prefix}${formatMoney(Math.abs(amount), currency)}`;
}

export function formatPercent(value: number): string {
  const prefix = value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(2)}%`;
}

export function parseIntegerNominal(value: string | number): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.trunc(numeric);
}

export function formatNominal(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return String(Math.trunc(value));
}

export function accountTypeLabel(type: AccountType): string {
  switch (type) {
    case 'cash':
      return 'Efectivo';
    case 'bank':
      return 'Banco';
    case 'ewallet':
      return 'Billetera Virtual';
    case 'credit_card':
      return 'Tarjeta de Crédito';
    case 'brokerage':
      return 'Comitente';
  }
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
