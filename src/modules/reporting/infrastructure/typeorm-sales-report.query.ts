import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, ObjectLiteral, SelectQueryBuilder } from 'typeorm';

import type { DateRange } from '@shared/application/date-range';

import type {
  PaymentMethodBreakdown,
  SalesReportQuery,
  SalesSummary,
  TopProduct,
} from '../application/sales-report.query';

interface TotalsRow {
  total_cents: string | null;
  count: string;
}

interface MethodRow {
  method: string;
  count: string;
  total_cents: string;
}

interface TopProductRow {
  product_id: string;
  product_name: string;
  quantity_sold: string;
  total_cents: string;
}

/**
 * Implementación de solo lectura sobre las tablas de Sales (orders, payments,
 * order_items). Usa SQL agregado — no rehidrata agregados del dominio.
 */
@Injectable()
export class TypeOrmSalesReportQuery implements SalesReportQuery {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async summary(range: DateRange): Promise<SalesSummary> {
    const totals = await this.applyRange(
      this.dataSource
        .createQueryBuilder()
        .select('COALESCE(SUM(o.total_cents), 0)', 'total_cents')
        .addSelect('COUNT(*)', 'count')
        .from('orders', 'o'),
      range,
    ).getRawOne<TotalsRow>();

    const methodRows = await this.applyRange(
      this.dataSource
        .createQueryBuilder()
        .select('p.method', 'method')
        .addSelect('COUNT(*)', 'count')
        .addSelect('COALESCE(SUM(p.amount_cents), 0)', 'total_cents')
        .from('payments', 'p')
        .innerJoin('orders', 'o', 'o.id = p.order_id')
        .groupBy('p.method')
        .orderBy('total_cents', 'DESC'),
      range,
    ).getRawMany<MethodRow>();

    const totalCents = Number(totals?.total_cents ?? 0);
    const byMethod: PaymentMethodBreakdown[] = methodRows.map((row) => ({
      method: row.method,
      count: Number(row.count),
      totalCents: Number(row.total_cents),
      total: Number(row.total_cents) / 100,
    }));

    return {
      from: range.from?.toISOString() ?? null,
      to: range.to?.toISOString() ?? null,
      totalCents,
      total: totalCents / 100,
      count: Number(totals?.count ?? 0),
      byMethod,
    };
  }

  async topProducts(range: DateRange, limit: number): Promise<TopProduct[]> {
    const rows = await this.applyRange(
      this.dataSource
        .createQueryBuilder()
        .select('i.product_id', 'product_id')
        .addSelect('MAX(i.product_name)', 'product_name')
        .addSelect('SUM(i.quantity)', 'quantity_sold')
        .addSelect('SUM(i.subtotal_cents)', 'total_cents')
        .from('order_items', 'i')
        .innerJoin('orders', 'o', 'o.id = i.order_id')
        .groupBy('i.product_id')
        .orderBy('quantity_sold', 'DESC')
        .addOrderBy('total_cents', 'DESC')
        .limit(limit),
      range,
    ).getRawMany<TopProductRow>();

    return rows.map((row) => ({
      productId: row.product_id,
      productName: row.product_name,
      quantitySold: Number(row.quantity_sold),
      totalCents: Number(row.total_cents),
      total: Number(row.total_cents) / 100,
    }));
  }

  /** Filtra por `o.created_at` (todas las consultas parten de `orders` con alias `o`). */
  private applyRange<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    range: DateRange,
  ): SelectQueryBuilder<T> {
    if (range.from) {
      qb.andWhere('o.created_at >= :from', { from: range.from });
    }
    if (range.to) {
      qb.andWhere('o.created_at <= :to', { to: range.to });
    }
    return qb;
  }
}
