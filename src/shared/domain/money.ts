import { DomainValidationError } from './domain-error';

/**
 * Value object monetario. Representa montos como enteros en centavos —
 * nunca floats — para evitar errores de redondeo.
 * Inmutable: toda operación devuelve una nueva instancia.
 */
export class Money {
  private constructor(readonly cents: number) {}

  static fromCents(cents: number): Money {
    if (!Number.isSafeInteger(cents)) {
      throw new DomainValidationError(
        `Money must be an integer amount of cents, got ${cents}`,
      );
    }
    if (cents < 0) {
      throw new DomainValidationError('Money cannot be negative');
    }
    return new Money(cents);
  }

  static zero(): Money {
    return new Money(0);
  }

  add(other: Money): Money {
    return Money.fromCents(this.cents + other.cents);
  }

  subtract(other: Money): Money {
    return Money.fromCents(this.cents - other.cents);
  }

  multiply(factor: number): Money {
    if (!Number.isSafeInteger(factor) || factor < 0) {
      throw new DomainValidationError(
        `Money can only be multiplied by a non-negative integer, got ${factor}`,
      );
    }
    return Money.fromCents(this.cents * factor);
  }

  isGreaterThanOrEqual(other: Money): boolean {
    return this.cents >= other.cents;
  }

  equals(other: Money): boolean {
    return this.cents === other.cents;
  }

  /** Monto decimal para respuestas de API y tickets (p. ej. 1550 → 15.5). */
  toDecimal(): number {
    return this.cents / 100;
  }
}
