import { Order } from '../domain/order';

export interface SaleItemModifierView {
  modifierId: string;
  modifierName: string;
  optionId: string;
  optionName: string;
  optionPriceCents: number;
}

export interface SaleItemView {
  productId: string;
  productName: string;
  unitPriceCents: number;
  unitPrice: number;
  quantity: number;
  subtotalCents: number;
  subtotal: number;
  modifierSelections: SaleItemModifierView[];
  notes?: string;
}

export interface SalePaymentView {
  method: string;
  amountCents: number;
  amount: number;
  amountReceivedCents: number | null;
  changeCents: number | null;
}

export interface SaleView {
  id: string;
  folio: number;
  status: string;
  totalCents: number;
  total: number;
  items: SaleItemView[];
  payment: SalePaymentView;
  createdByUserId: string;
  createdAt: string;
}

export function toSaleView(order: Order): SaleView {
  return {
    id: order.id,
    folio: order.folio,
    status: order.status,
    totalCents: order.total.cents,
    total: order.total.toDecimal(),
    items: order.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      unitPriceCents: item.unitPrice.cents,
      unitPrice: item.unitPrice.toDecimal(),
      quantity: item.quantity,
      subtotalCents: item.subtotal.cents,
      subtotal: item.subtotal.toDecimal(),
      modifierSelections: item.modifierSelections.map((selection) => ({
        modifierId: selection.modifierId,
        modifierName: selection.modifierName,
        optionId: selection.optionId,
        optionName: selection.optionName,
        optionPriceCents: selection.optionPriceCents,
      })),
      notes: item.notes,
    })),
    payment: {
      method: order.payment.method,
      amountCents: order.payment.amount.cents,
      amount: order.payment.amount.toDecimal(),
      amountReceivedCents: order.payment.amountReceived?.cents ?? null,
      changeCents: order.payment.change?.cents ?? null,
    },
    createdByUserId: order.createdByUserId,
    createdAt: order.createdAt.toISOString(),
  };
}
