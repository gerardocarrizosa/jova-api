import { Money } from '@shared/domain/money';
import { Uuid } from '@shared/domain/uuid';

import { Order } from '../../domain/order';
import { OrderItem } from '../../domain/order-item';
import { Payment } from '../../domain/payment';
import { OrderItemModifierOrmEntity } from './order-item-modifier.orm-entity';
import { OrderItemOrmEntity } from './order-item.orm-entity';
import { OrderOrmEntity } from './order.orm-entity';
import { PaymentOrmEntity } from './payment.orm-entity';

export const OrderMapper = {
  toDomain(entity: OrderOrmEntity): Order {
    const items = entity.items.map((item) =>
      OrderItem.restore({
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        unitPrice: Money.fromCents(item.unitPriceCents),
        quantity: item.quantity,
        subtotal: Money.fromCents(item.subtotalCents),
        modifierSelections: (item.modifiers ?? []).map((modifier) => ({
          modifierId: modifier.modifierId,
          modifierName: modifier.modifierName,
          optionId: modifier.optionId,
          optionName: modifier.optionName,
          optionPriceCents: modifier.optionPriceCents,
        })),
        notes: item.notes ?? undefined,
      }),
    );

    const payment = Payment.restore({
      id: entity.payment.id,
      method: entity.payment.method,
      amount: Money.fromCents(entity.payment.amountCents),
      amountReceived:
        entity.payment.amountReceivedCents === null
          ? null
          : Money.fromCents(entity.payment.amountReceivedCents),
      change:
        entity.payment.changeCents === null
          ? null
          : Money.fromCents(entity.payment.changeCents),
    });

    return Order.restore({
      id: entity.id,
      folio: entity.folio,
      items,
      payment,
      total: Money.fromCents(entity.totalCents),
      status: entity.status,
      createdByUserId: entity.createdByUserId,
      createdAt: entity.createdAt,
    });
  },

  toOrm(order: Order): OrderOrmEntity {
    const entity = new OrderOrmEntity();
    entity.id = order.id;
    entity.folio = order.folio;
    entity.totalCents = order.total.cents;
    entity.status = order.status;
    entity.createdByUserId = order.createdByUserId;
    entity.createdAt = order.createdAt;

    entity.items = order.items.map((item) => {
      const itemEntity = new OrderItemOrmEntity();
      itemEntity.id = item.id;
      itemEntity.orderId = order.id;
      itemEntity.productId = item.productId;
      itemEntity.productName = item.productName;
      itemEntity.unitPriceCents = item.unitPrice.cents;
      itemEntity.quantity = item.quantity;
      itemEntity.subtotalCents = item.subtotal.cents;
      itemEntity.notes = item.notes ?? null;
      itemEntity.modifiers = item.modifierSelections.map((selection) => {
        const modifierEntity = new OrderItemModifierOrmEntity();
        modifierEntity.id = Uuid.create();
        modifierEntity.orderItemId = item.id;
        modifierEntity.modifierId = selection.modifierId;
        modifierEntity.modifierName = selection.modifierName;
        modifierEntity.optionId = selection.optionId;
        modifierEntity.optionName = selection.optionName;
        modifierEntity.optionPriceCents = selection.optionPriceCents;
        return modifierEntity;
      });
      return itemEntity;
    });

    const payment = new PaymentOrmEntity();
    payment.id = order.payment.id;
    payment.orderId = order.id;
    payment.method = order.payment.method;
    payment.amountCents = order.payment.amount.cents;
    payment.amountReceivedCents = order.payment.amountReceived?.cents ?? null;
    payment.changeCents = order.payment.change?.cents ?? null;
    entity.payment = payment;

    return entity;
  },
};
