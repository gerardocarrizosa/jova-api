import { Inject, Injectable } from '@nestjs/common';

import { NotFoundError } from '@shared/domain/domain-error';

import { Order } from '../../domain/order';
import type { OrderRepository } from '../../domain/order.repository';
import { ORDER_REPOSITORY } from '../../domain/order.repository';
import { SaleView, toSaleView } from '../views';

@Injectable()
export class GetSaleDetailUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
  ) {}

  async execute(id: string): Promise<SaleView> {
    return toSaleView(await this.load(id));
  }

  async loadOrder(id: string): Promise<Order> {
    return this.load(id);
  }

  private async load(id: string): Promise<Order> {
    const order = await this.orders.findById(id);
    if (!order) {
      throw new NotFoundError('Sale', id);
    }
    return order;
  }
}
