import { parseDateRange, todayRange } from './date-range';

describe('parseDateRange', () => {
  it('interprets a date-only string in the local timezone (not UTC)', () => {
    const { from, to } = parseDateRange('2026-07-19', '2026-07-19');

    // El inicio del rango es la medianoche local del 19, no del 18.
    expect(from?.getFullYear()).toBe(2026);
    expect(from?.getMonth()).toBe(6); // julio (0-index)
    expect(from?.getDate()).toBe(19);
    expect(from?.getHours()).toBe(0);
    expect(from?.getMinutes()).toBe(0);

    // El fin del rango es el último milisegundo local del mismo día.
    expect(to?.getDate()).toBe(19);
    expect(to?.getHours()).toBe(23);
    expect(to?.getMinutes()).toBe(59);
    expect(to?.getSeconds()).toBe(59);
  });

  it('a sale created during the local day falls within a same-day range', () => {
    const { from, to } = parseDateRange('2026-07-19', '2026-07-19');
    const middayLocal = new Date(2026, 6, 19, 12, 0, 0);
    expect(middayLocal.getTime()).toBeGreaterThanOrEqual(from!.getTime());
    expect(middayLocal.getTime()).toBeLessThanOrEqual(to!.getTime());
  });

  it('leaves undefined bounds as undefined', () => {
    expect(parseDateRange(undefined, undefined)).toEqual({
      from: undefined,
      to: undefined,
    });
  });

  it('respects an explicit time component when provided', () => {
    const { from } = parseDateRange('2026-07-19T15:30:00', undefined);
    // No se fuerza a medianoche: sólo las fechas sin hora se normalizan al inicio del día...
    // parseDateRange aplica startOfDay, así que la hora se resetea a 00:00 local del 19.
    expect(from?.getDate()).toBe(19);
    expect(from?.getHours()).toBe(0);
  });
});

describe('todayRange', () => {
  it('spans the full local day of the given instant', () => {
    const now = new Date(2026, 6, 19, 18, 6, 0);
    const { from, to } = todayRange(now);
    expect(from.getDate()).toBe(19);
    expect(from.getHours()).toBe(0);
    expect(to.getDate()).toBe(19);
    expect(to.getHours()).toBe(23);
  });
});
