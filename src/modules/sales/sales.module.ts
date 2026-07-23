import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FOLIO_GENERATOR } from './application/ports/folio-generator.port';
import { PRODUCT_CATALOG } from './application/ports/product-catalog.port';
import { ConfirmSaleUseCase } from './application/use-cases/confirm-sale.use-case';
import { GetSaleDetailUseCase } from './application/use-cases/get-sale-detail.use-case';
import {
  BUSINESS_NAME,
  GetTicketUseCase,
} from './application/use-cases/get-ticket.use-case';
import { ListSalesUseCase } from './application/use-cases/list-sales.use-case';
import { ORDER_REPOSITORY } from './domain/order.repository';
import { CatalogQueryAdapter } from './infrastructure/catalog/catalog-query.adapter';
import { OrderItemModifierOrmEntity } from './infrastructure/persistence/order-item-modifier.orm-entity';
import { OrderItemOrmEntity } from './infrastructure/persistence/order-item.orm-entity';
import { OrderOrmEntity } from './infrastructure/persistence/order.orm-entity';
import { PaymentOrmEntity } from './infrastructure/persistence/payment.orm-entity';
import { PgSequenceFolioGenerator } from './infrastructure/persistence/pg-sequence-folio-generator';
import { TypeOrmOrderRepository } from './infrastructure/persistence/typeorm-order.repository';
import { SalesController } from './presentation/sales.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OrderOrmEntity,
      OrderItemOrmEntity,
      OrderItemModifierOrmEntity,
      PaymentOrmEntity,
    ]),
  ],
  controllers: [SalesController],
  providers: [
    ConfirmSaleUseCase,
    ListSalesUseCase,
    GetSaleDetailUseCase,
    GetTicketUseCase,
    { provide: ORDER_REPOSITORY, useClass: TypeOrmOrderRepository },
    { provide: FOLIO_GENERATOR, useClass: PgSequenceFolioGenerator },
    { provide: PRODUCT_CATALOG, useClass: CatalogQueryAdapter },
    {
      provide: BUSINESS_NAME,
      inject: [ConfigService],
      useFactory: (config: ConfigService): string =>
        config.getOrThrow<string>('BUSINESS_NAME'),
    },
  ],
})
export class SalesModule {}
