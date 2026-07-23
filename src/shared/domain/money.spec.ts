import { DomainValidationError } from './domain-error';
import { Money } from './money';

describe('Money', () => {
  it('creates from a positive integer amount of cents', () => {
    const money = Money.fromCents(1550);
    expect(money.cents).toBe(1550);
    expect(money.toDecimal()).toBe(15.5);
  });

  it('zero() is 0 cents', () => {
    expect(Money.zero().cents).toBe(0);
  });

  it('rejects non-integer cents', () => {
    expect(() => Money.fromCents(10.5)).toThrow(DomainValidationError);
  });

  it('rejects negative cents', () => {
    expect(() => Money.fromCents(-1)).toThrow(DomainValidationError);
  });

  it('adds and subtracts producing new instances', () => {
    const a = Money.fromCents(1000);
    const b = Money.fromCents(250);
    expect(a.add(b).cents).toBe(1250);
    expect(a.subtract(b).cents).toBe(750);
    // inmutable
    expect(a.cents).toBe(1000);
  });

  it('subtract cannot go below zero', () => {
    expect(() => Money.fromCents(100).subtract(Money.fromCents(200))).toThrow(
      DomainValidationError,
    );
  });

  it('multiplies by a non-negative integer', () => {
    expect(Money.fromCents(450).multiply(3).cents).toBe(1350);
    expect(Money.fromCents(450).multiply(0).cents).toBe(0);
  });

  it('rejects multiplication by a non-integer or negative factor', () => {
    expect(() => Money.fromCents(100).multiply(1.5)).toThrow(
      DomainValidationError,
    );
    expect(() => Money.fromCents(100).multiply(-2)).toThrow(
      DomainValidationError,
    );
  });

  it('compares amounts', () => {
    expect(
      Money.fromCents(100).isGreaterThanOrEqual(Money.fromCents(100)),
    ).toBe(true);
    expect(Money.fromCents(99).isGreaterThanOrEqual(Money.fromCents(100))).toBe(
      false,
    );
    expect(Money.fromCents(100).equals(Money.fromCents(100))).toBe(true);
  });
});
