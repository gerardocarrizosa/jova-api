import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';

import { PaginatedResult, paginate } from '@shared/application/pagination';

import { Order } from '../../domain/order';
import {
  OrderRepository,
  SalesHistoryFilter,
  SalesHistoryRow,
} from '../../domain/order.repository';
import { OrderMapper } from './order.mapper';
import { OrderOrmEntity } from './order.orm-entity';

@Injectable()
export class TypeOrmOrderRepository implements OrderRepository {
  constructor(
    @InjectRepository(OrderOrmEntity)
    private readonly repository: Repository<OrderOrmEntity>,
  ) {}

  async findById(id: string): Promise<Order | null> {
    const entity = await this.repository.findOne({
      where: { id },
      relations: { items: true, payment: true },
    });
    return entity ? OrderMapper.toDomain(entity) : null;
  }

  async save(order: Order): Promise<void> {
    await this.repository.save(OrderMapper.toOrm(order));
  }

  async history(
    filter: SalesHistoryFilter,
  ): Promise<PaginatedResult<SalesHistoryRow>> {
    const createdAt =
      filter.from && filter.to
        ? Between(filter.from, filter.to)
        : filter.from
          ? MoreThanOrEqual(filter.from)
          : filter.to
            ? LessThanOrEqual(filter.to)
            : undefined;

    const [entities, total] = await this.repository.findAndCount({
      where: createdAt ? { createdAt } : {},
      relations: { payment: true },
      order: { folio: 'DESC' },
      skip: (filter.page - 1) * filter.limit,
      take: filter.limit,
    });

    const rows: SalesHistoryRow[] = entities.map((entity) => ({
      id: entity.id,
      folio: entity.folio,
      total: entity.totalCents / 100,
      paymentMethod: entity.payment.method,
      createdAt: entity.createdAt,
    }));

    return paginate(rows, total, filter);
  }
}
