import { DomainValidationError } from '@shared/domain/domain-error';
import { Money } from '@shared/domain/money';
import { Uuid } from '@shared/domain/uuid';

export interface OrderItemModifierSelection {
  modifierId: string;
  modifierName: string;
  optionId: string;
  optionName: string;
  optionPriceCents: number;
}

interface OrderItemProps {
  id: string;
  productId: string;
  productName: string;
  unitPrice: Money;
  quantity: number;
  subtotal: Money;
  modifierSelections: OrderItemModifierSelection[];
  notes?: string;
}

/**
 * Renglón de una venta. Congela nombre y precio del producto (snapshot):
 * el historial y el ticket nunca cambian si el producto se edita o elimina después.
 */
export class OrderItem {
  readonly id: string;
  readonly productId: string;
  readonly productName: string;
  readonly unitPrice: Money;
  readonly quantity: number;
  readonly subtotal: Money;
  readonly modifierSelections: readonly OrderItemModifierSelection[];
  readonly notes?: string;

  private constructor(props: OrderItemProps) {
    this.id = props.id;
    this.productId = props.productId;
    this.productName = props.productName;
    this.unitPrice = props.unitPrice;
    this.quantity = props.quantity;
    this.subtotal = props.subtotal;
    this.modifierSelections = props.modifierSelections;
    this.notes = props.notes;
  }

  static create(props: {
    productId: string;
    productName: string;
    unitPrice: Money;
    quantity: number;
    modifierSelections?: OrderItemModifierSelection[];
    notes?: string;
  }): OrderItem {
    if (!Number.isInteger(props.quantity) || props.quantity < 1) {
      throw new DomainValidationError(
        `Quantity for "${props.productName}" must be a positive integer`,
      );
    }
    const selections = props.modifierSelections ?? [];
    const extraCents = selections.reduce(
      (sum, selection) => sum + selection.optionPriceCents,
      0,
    );
    const unitPrice = props.unitPrice.add(Money.fromCents(extraCents));
    return new OrderItem({
      id: Uuid.create(),
      productId: props.productId,
      productName: props.productName,
      unitPrice,
      quantity: props.quantity,
      subtotal: unitPrice.multiply(props.quantity),
      modifierSelections: selections,
      notes: props.notes,
    });
  }

  static restore(props: OrderItemProps): OrderItem {
    return new OrderItem(props);
  }
}
