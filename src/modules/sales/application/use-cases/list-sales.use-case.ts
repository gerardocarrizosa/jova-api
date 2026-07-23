import { Inject, Injectable } from '@nestjs/common';

import { PaginatedResult } from '@shared/application/pagination';

import type {
  OrderRepository,
  SalesHistoryRow,
} from '../../domain/order.repository';
import { ORDER_REPOSITORY } from '../../domain/order.repository';

export interface ListSalesInput {
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}

export interface SalesHistoryItemView {
  id: string;
  folio: number;
  total: number;
  paymentMethod: string;
  createdAt: string;
}

@Injectable()
export class ListSalesUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
  ) {}

  async execute(
    input: ListSalesInput,
  ): Promise<PaginatedResult<SalesHistoryItemView>> {
    const result = await this.orders.history(input);
    return { ...result, items: result.items.map(toHistoryView) };
  }
}

function toHistoryView(row: SalesHistoryRow): SalesHistoryItemView {
  return {
    id: row.id,
    folio: row.folio,
    total: row.total,
    paymentMethod: row.paymentMethod,
    createdAt: row.createdAt.toISOString(),
  };
}
