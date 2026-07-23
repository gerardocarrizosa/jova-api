import { PaginatedResult, PageQuery } from '@shared/application/pagination';

import { Order } from './order';

export interface SalesHistoryFilter extends PageQuery {
  /** Inclusivo, inicio del día. */
  from?: Date;
  /** Inclusivo, fin del día. */
  to?: Date;
}

export interface SalesHistoryRow {
  id: string;
  folio: number;
  total: number;
  paymentMethod: string;
  createdAt: Date;
}

export const ORDER_REPOSITORY = Symbol('OrderRepository');

export interface OrderRepository {
  findById(id: string): Promise<Order | null>;
  /** Persiste una venta nueva; el folio ya viene asignado. */
  save(order: Order): Promise<void>;
  /** Listado ligero para el historial (no rehidrata el agregado completo). */
  history(
    filter: SalesHistoryFilter,
  ): Promise<PaginatedResult<SalesHistoryRow>>;
}
