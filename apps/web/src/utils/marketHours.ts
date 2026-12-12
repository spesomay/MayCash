export interface UsMarketStatus {
  isOpen: boolean;
  isWeekend: boolean;
  nyTimeLabel: string;
  nyDayLabel: string;
  headline: string;
  detail: string;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const DAY_NAME_ES: Record<number, string> = {
  0: 'Domingo',
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
};

export function getUsMarketStatus(now: Date = new Date()): UsMarketStatus {
  const partsFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = partsFormatter.formatToParts(now);
  const weekdayStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hourNum = Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24;
  const minuteNum = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');

  const dayIndex = WEEKDAY_MAP[weekdayStr] ?? 1;
  const isWeekend = dayIndex === 0 || dayIndex === 6;
  const totalMinutes = hourNum * 60 + minuteNum;

  const openMinutes = 9 * 60 + 30; // 09:30 ET
  const closeMinutes = 16 * 60; // 16:00 ET

  const isOpen = !isWeekend && totalMinutes >= openMinutes && totalMinutes < closeMinutes;

  const hh = String(hourNum).padStart(2, '0');
  const mm = String(minuteNum).padStart(2, '0');
  const nyTimeLabel = `${hh}:${mm} ET`;
  const nyDayLabel = DAY_NAME_ES[dayIndex] ?? '';

  if (isOpen) {
    return {
      isOpen: true,
      isWeekend: false,
      nyTimeLabel,
      nyDayLabel,
      headline: 'Mercado Internacional (NYSE / NASDAQ): ABIERTO',
      detail:
        'Sesión activa en horario de Nueva York (lun a vie, 09:30 a 16:00 ET). Las cotizaciones reflejan precios de rueda en curso.',
    };
  }

  return {
    isOpen: false,
    isWeekend,
    nyTimeLabel,
    nyDayLabel,
    headline: 'Mercado Internacional (NYSE / NASDAQ): CERRADO',
    detail: isWeekend
      ? 'Fin de semana: la bolsa de EE. UU. está cerrada. Las cotizaciones corresponden al último cierre del viernes.'
      : 'Fuera de horario regular (lun a vie, 09:30 a 16:00 ET). Las cotizaciones mostradas corresponden al último cierre de mercado.',
  };
}
