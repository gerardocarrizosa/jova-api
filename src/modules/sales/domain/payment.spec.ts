import { DomainValidationError } from '@shared/domain/domain-error';
import { Money } from '@shared/domain/money';

import { Payment } from './payment';
import { PaymentMethod } from './payment-method';

describe('Payment', () => {
  const total = Money.fromCents(9000);

  describe('cash', () => {
    it('computes change as amountReceived - total', () => {
      const payment = Payment.create(PaymentMethod.Cash, total, 10000);
      expect(payment.method).toBe(PaymentMethod.Cash);
      expect(payment.amount.cents).toBe(9000);
      expect(payment.amountReceived?.cents).toBe(10000);
      expect(payment.change?.cents).toBe(1000);
    });

    it('allows exact amount (zero change)', () => {
      const payment = Payment.create(PaymentMethod.Cash, total, 9000);
      expect(payment.change?.cents).toBe(0);
    });

    it('requires amountReceived', () => {
      expect(() => Payment.create(PaymentMethod.Cash, total)).toThrow(
        DomainValidationError,
      );
    });

    it('rejects amountReceived below the total', () => {
      expect(() => Payment.create(PaymentMethod.Cash, total, 5000)).toThrow(
        'amountReceived cannot be less than the order total',
      );
    });
  });

  describe.each([PaymentMethod.Card, PaymentMethod.BankTransfer])(
    'non-cash: %s',
    (method) => {
      it('has no amountReceived nor change', () => {
        const payment = Payment.create(method, total);
        expect(payment.amountReceived).toBeNull();
        expect(payment.change).toBeNull();
        expect(payment.amount.cents).toBe(9000);
      });

      it('rejects an amountReceived', () => {
        expect(() => Payment.create(method, total, 9000)).toThrow(
          'amountReceived only applies to cash payments',
        );
      });
    },
  );
});
