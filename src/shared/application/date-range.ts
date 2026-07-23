export interface DateRange {
  from?: Date;
  to?: Date;
}

/**
 * Convierte fechas ISO (con o sin hora) en un rango inclusivo:
 * `from` al inicio del día y `to` al final del día cuando vienen sin hora.
 */
export function parseDateRange(from?: string, to?: string): DateRange {
  return {
    from: from ? startOfDay(parseLocal(from)) : undefined,
    to: to ? endOfDay(parseLocal(to)) : undefined,
  };
}

/**
 * Una fecha sin hora (`YYYY-MM-DD`) debe interpretarse en la zona horaria local,
 * no en UTC: `new Date('2026-07-19')` es medianoche UTC y desplazaría el día.
 */
function parseLocal(value: string): Date {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (dateOnly) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(value);
}

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function endOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(23, 59, 59, 999);
  return copy;
}

export function todayRange(now: Date = new Date()): Required<DateRange> {
  return { from: startOfDay(now), to: endOfDay(now) };
}
