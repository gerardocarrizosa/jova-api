import { Inject, Injectable } from '@nestjs/common';

import { Order } from '../../domain/order';
import { GetSaleDetailUseCase } from './get-sale-detail.use-case';

export const BUSINESS_NAME = Symbol('BusinessName');

export interface TicketLineModifierView {
  modifierName: string;
  optionName: string;
  optionPrice: number;
}

export interface TicketLineView {
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  modifiers: TicketLineModifierView[];
  notes?: string;
}

/** Estructura pensada para renderizar en navegador hoy y mapear a ESC/POS después. */
export interface TicketView {
  businessName: string;
  folio: number;
  date: string;
  time: string;
  lines: TicketLineView[];
  total: number;
  paymentMethod: string;
  amountReceived: number | null;
  change: number | null;
}

@Injectable()
export class GetTicketUseCase {
  constructor(
    private readonly getSaleDetail: GetSaleDetailUseCase,
    @Inject(BUSINESS_NAME) private readonly businessName: string,
  ) {}

  async execute(orderId: string): Promise<TicketView> {
    const order = await this.getSaleDetail.loadOrder(orderId);
    return this.buildTicket(order);
  }

  private buildTicket(order: Order): TicketView {
    const createdAt = order.createdAt;
    return {
      businessName: this.businessName,
      folio: order.folio,
      date: createdAt.toLocaleDateString('es-MX'),
      time: createdAt.toLocaleTimeString('es-MX'),
      lines: order.items.map((item) => ({
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice.toDecimal(),
        subtotal: item.subtotal.toDecimal(),
        modifiers: item.modifierSelections.map((selection) => ({
          modifierName: selection.modifierName,
          optionName: selection.optionName,
          optionPrice: selection.optionPriceCents / 100,
        })),
        notes: item.notes,
      })),
      total: order.total.toDecimal(),
      paymentMethod: order.payment.method,
      amountReceived: order.payment.amountReceived?.toDecimal() ?? null,
      change: order.payment.change?.toDecimal() ?? null,
    };
  }
}
