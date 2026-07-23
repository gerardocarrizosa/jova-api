import { DomainValidationError } from '@shared/domain/domain-error';
import { Money } from '@shared/domain/money';

import { OrderItem, OrderItemModifierSelection } from './order-item';
import { Payment } from './payment';
import { PaymentMethod } from './payment-method';

export enum OrderStatus {
  Completed = 'completed',
}

export interface NewOrderItem {
  productId: string;
  productName: string;
  unitPrice: Money;
  quantity: number;
  modifierSelections?: OrderItemModifierSelection[];
  notes?: string;
}

export interface CreateOrderProps {
  /** UUID generado por el cliente — clave de idempotencia para el flujo offline. */
  id: string;
  folio: number;
  items: NewOrderItem[];
  paymentMethod: PaymentMethod;
  amountReceivedCents?: number;
  createdByUserId: string;
  createdAt?: Date;
}

interface RestoreOrderProps {
  id: string;
  folio: number;
  items: OrderItem[];
  payment: Payment;
  total: Money;
  status: OrderStatus;
  createdByUserId: string;
  createdAt: Date;
}

/**
 * Agregado raíz de una venta confirmada. Inmutable tras su creación
 * (las ventas no se editan). El total se calcula desde los renglones
 * y el pago se valida contra ese total.
 */
export class Order {
  readonly id: string;
  readonly folio: number;
  readonly items: readonly OrderItem[];
  readonly payment: Payment;
  readonly total: Money;
  readonly status: OrderStatus;
  readonly createdByUserId: string;
  readonly createdAt: Date;

  private constructor(props: RestoreOrderProps) {
    this.id = props.id;
    this.folio = props.folio;
    this.items = props.items;
    this.payment = props.payment;
    this.total = props.total;
    this.status = props.status;
    this.createdByUserId = props.createdByUserId;
    this.createdAt = props.createdAt;
  }

  static create(props: CreateOrderProps): Order {
    if (props.items.length === 0) {
      throw new DomainValidationError(
        'An order must contain at least one item',
      );
    }

    const items = props.items.map((item) =>
      OrderItem.create({
        productId: item.productId,
        productName: item.productName,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        modifierSelections: item.modifierSelections,
        notes: item.notes,
      }),
    );

    const total = items.reduce(
      (sum, item) => sum.add(item.subtotal),
      Money.zero(),
    );
    const payment = Payment.create(
      props.paymentMethod,
      total,
      props.amountReceivedCents,
    );

    return new Order({
      id: props.id,
      folio: props.folio,
      items,
      payment,
      total,
      status: OrderStatus.Completed,
      createdByUserId: props.createdByUserId,
      createdAt: props.createdAt ?? new Date(),
    });
  }

  static restore(props: RestoreOrderProps): Order {
    return new Order(props);
  }
}
