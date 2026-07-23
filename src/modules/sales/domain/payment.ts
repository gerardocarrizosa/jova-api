import { DomainValidationError } from '@shared/domain/domain-error';
import { Money } from '@shared/domain/money';
import { Uuid } from '@shared/domain/uuid';

import { PaymentMethod } from './payment-method';

interface PaymentProps {
  id: string;
  method: PaymentMethod;
  amount: Money;
  amountReceived: Money | null;
  change: Money | null;
}

/**
 * Value object dentro del agregado Order (1 venta = 1 pago).
 * Invariantes:
 *  - CASH  → amountReceived >= total; change = amountReceived - total
 *  - otros → sin amountReceived ni change
 */
export class Payment {
  readonly id: string;
  readonly method: PaymentMethod;
  readonly amount: Money;
  readonly amountReceived: Money | null;
  readonly change: Money | null;

  private constructor(props: PaymentProps) {
    this.id = props.id;
    this.method = props.method;
    this.amount = props.amount;
    this.amountReceived = props.amountReceived;
    this.change = props.change;
  }

  static create(
    method: PaymentMethod,
    total: Money,
    amountReceivedCents?: number,
  ): Payment {
    if (method === PaymentMethod.Cash) {
      if (amountReceivedCents === undefined) {
        throw new DomainValidationError(
          'amountReceived is required for cash payments',
        );
      }
      const amountReceived = Money.fromCents(amountReceivedCents);
      if (!amountReceived.isGreaterThanOrEqual(total)) {
        throw new DomainValidationError(
          'amountReceived cannot be less than the order total',
        );
      }
      return new Payment({
        id: Uuid.create(),
        method,
        amount: total,
        amountReceived,
        change: amountReceived.subtract(total),
      });
    }

    if (amountReceivedCents !== undefined) {
      throw new DomainValidationError(
        'amountReceived only applies to cash payments',
      );
    }
    return new Payment({
      id: Uuid.create(),
      method,
      amount: total,
      amountReceived: null,
      change: null,
    });
  }

  static restore(props: PaymentProps): Payment {
    return new Payment(props);
  }
}
