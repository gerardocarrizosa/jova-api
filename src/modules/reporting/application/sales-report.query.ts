import type { DateRange } from '@shared/application/date-range';

/** Token de inyección del puerto de consultas de reportes. */
export const SALES_REPORT_QUERY = Symbol('SalesReportQuery');

/** Desglose de ventas por método de pago. */
export interface PaymentMethodBreakdown {
  method: string;
  count: number;
  totalCents: number;
  total: number;
}

/** Resumen de ventas de un periodo. */
export interface SalesSummary {
  from: string | null;
  to: string | null;
  totalCents: number;
  total: number;
  count: number;
  byMethod: PaymentMethodBreakdown[];
}

/** Producto más vendido en un periodo (por unidades). */
export interface TopProduct {
  productId: string;
  productName: string;
  quantitySold: number;
  totalCents: number;
  total: number;
}

/**
 * Puerto de solo lectura para reportes (CQRS-lite): proyecta directamente
 * sobre las tablas de Sales con SQL agregado, sin pasar por el dominio.
 */
export interface SalesReportQuery {
  summary(range: DateRange): Promise<SalesSummary>;
  topProducts(range: DateRange, limit: number): Promise<TopProduct[]>;
}
