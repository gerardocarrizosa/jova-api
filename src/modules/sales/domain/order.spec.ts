import { randomUUID } from 'node:crypto';

import { DomainValidationError } from '@shared/domain/domain-error';
import { Money } from '@shared/domain/money';

import { NewOrderItem, Order } from './order';
import { PaymentMethod } from './payment-method';

function item(overrides: Partial<NewOrderItem> = {}): NewOrderItem {
  return {
    productId: randomUUID(),
    productName: 'Latte',
    unitPrice: Money.fromCents(4500),
    quantity: 2,
    ...overrides,
  };
}

function baseProps(
  overrides: Partial<Parameters<typeof Order.create>[0]> = {},
) {
  return {
    id: randomUUID(),
    folio: 1000,
    items: [item()],
    paymentMethod: PaymentMethod.Cash,
    amountReceivedCents: 10000,
    createdByUserId: randomUUID(),
    ...overrides,
  };
}

describe('Order.create', () => {
  it('computes the total as the sum of item subtotals', () => {
    const order = Order.create(
      baseProps({
        items: [
          item({ unitPrice: Money.fromCents(4500), quantity: 2 }), // 9000
          item({ unitPrice: Money.fromCents(3000), quantity: 1 }), // 3000
        ],
        amountReceivedCents: 12000,
      }),
    );
    expect(order.total.cents).toBe(12000);
    expect(order.items).toHaveLength(2);
    expect(order.status).toBe('completed');
  });

  it('freezes a snapshot of each item (name, price, subtotal)', () => {
    const order = Order.create(
      baseProps({
        items: [
          item({
            productName: 'Cappuccino',
            unitPrice: Money.fromCents(5000),
            quantity: 3,
          }),
        ],
        amountReceivedCents: 15000,
      }),
    );
    const [line] = order.items;
    expect(line.productName).toBe('Cappuccino');
    expect(line.unitPrice.cents).toBe(5000);
    expect(line.subtotal.cents).toBe(15000);
  });

  it('builds a cash payment with change against the computed total', () => {
    const order = Order.create(baseProps({ amountReceivedCents: 10000 }));
    expect(order.total.cents).toBe(9000);
    expect(order.payment.change?.cents).toBe(1000);
  });

  it('rejects an order with no items', () => {
    expect(() => Order.create(baseProps({ items: [] }))).toThrow(
      DomainValidationError,
    );
  });

  it('rejects a non-positive quantity', () => {
    expect(() =>
      Order.create(baseProps({ items: [item({ quantity: 0 })] })),
    ).toThrow(DomainValidationError);
  });

  it('propagates the payment invariant (cash received < total)', () => {
    expect(() =>
      Order.create(
        baseProps({
          items: [item({ unitPrice: Money.fromCents(4500), quantity: 2 })],
          amountReceivedCents: 5000,
        }),
      ),
    ).toThrow('amountReceived cannot be less than the order total');
  });

  it('assigns the given folio and status completed', () => {
    const order = Order.create(baseProps({ folio: 1234 }));
    expect(order.folio).toBe(1234);
    expect(order.status).toBe('completed');
  });
});
