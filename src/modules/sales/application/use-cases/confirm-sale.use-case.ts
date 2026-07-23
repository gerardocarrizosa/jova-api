import { Inject, Injectable, Logger } from '@nestjs/common';

import {
  DomainValidationError,
  NotFoundError,
} from '@shared/domain/domain-error';
import { Money } from '@shared/domain/money';
import { Uuid } from '@shared/domain/uuid';

import { NewOrderItem, Order } from '../../domain/order';
import { OrderItemModifierSelection } from '../../domain/order-item';
import type { OrderRepository } from '../../domain/order.repository';
import { ORDER_REPOSITORY } from '../../domain/order.repository';
import { PaymentMethod } from '../../domain/payment-method';
import type { FolioGenerator } from '../ports/folio-generator.port';
import { FOLIO_GENERATOR } from '../ports/folio-generator.port';
import type {
  CatalogModifier,
  CatalogModifierOption,
  CatalogProduct,
  ProductCatalog,
} from '../ports/product-catalog.port';
import { PRODUCT_CATALOG } from '../ports/product-catalog.port';
import { SaleView, toSaleView } from '../views';

export interface ConfirmSaleItemInput {
  productId: string;
  quantity: number;
  modifierOptionIds?: string[];
  notes?: string;
}

export interface ConfirmSaleInput {
  /** UUID generado por el cliente. Clave de idempotencia (flujo offline). */
  id: string;
  items: ConfirmSaleItemInput[];
  paymentMethod: PaymentMethod;
  amountReceivedCents?: number;
  createdByUserId: string;
}

export interface ConfirmSaleResult {
  sale: SaleView;
  /** true si la venta ya existía (reenvío idempotente); false si se creó ahora. */
  alreadyExisted: boolean;
}

@Injectable()
export class ConfirmSaleUseCase {
  private readonly logger = new Logger(ConfirmSaleUseCase.name);

  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(FOLIO_GENERATOR) private readonly folios: FolioGenerator,
    @Inject(PRODUCT_CATALOG) private readonly catalog: ProductCatalog,
  ) {}

  async execute(input: ConfirmSaleInput): Promise<ConfirmSaleResult> {
    const orderId = Uuid.ensure(input.id, 'order id');

    // Idempotencia: un reenvío con el mismo id devuelve la venta existente.
    const existing = await this.orders.findById(orderId);
    if (existing) {
      return { sale: toSaleView(existing), alreadyExisted: true };
    }

    const items = await this.resolveItems(input.items);
    const folio = await this.folios.next();

    const order = Order.create({
      id: orderId,
      folio,
      items,
      paymentMethod: input.paymentMethod,
      amountReceivedCents: input.amountReceivedCents,
      createdByUserId: input.createdByUserId,
    });

    try {
      await this.orders.save(order);
    } catch (error) {
      // Carrera: dos reenvíos concurrentes del mismo id. El unique constraint
      // gana y devolvemos la venta que sí se persistió.
      const persisted = await this.orders.findById(orderId);
      if (persisted) {
        this.logger.warn(
          `Concurrent duplicate sale ${orderId} resolved idempotently`,
        );
        return { sale: toSaleView(persisted), alreadyExisted: true };
      }
      throw error;
    }

    return { sale: toSaleView(order), alreadyExisted: false };
  }

  private async resolveItems(
    inputs: ConfirmSaleItemInput[],
  ): Promise<NewOrderItem[]> {
    if (inputs.length === 0) {
      throw new DomainValidationError(
        'An order must contain at least one item',
      );
    }

    const requestedIds = inputs.map((item) =>
      Uuid.ensure(item.productId, 'productId'),
    );
    const products = await this.catalog.findByIds(requestedIds);
    const byId = new Map<string, CatalogProduct>(
      products.map((product) => [product.id, product]),
    );

    return inputs.map((input) => {
      const productId = Uuid.ensure(input.productId, 'productId');
      const product = byId.get(productId);
      if (!product) {
        throw new NotFoundError('Product', productId);
      }
      if (!product.active) {
        throw new DomainValidationError(
          `Product "${product.name}" is not available for sale`,
        );
      }

      const modifierOptionIds = input.modifierOptionIds ?? [];
      const selections = this.resolveModifierSelections(
        product,
        modifierOptionIds,
      );
      this.validateRequiredModifiers(product, selections);

      return {
        productId: product.id,
        productName: product.name,
        // Precio autoritativo del servidor, nunca del cliente.
        unitPrice: Money.fromCents(product.priceCents),
        quantity: input.quantity,
        modifierSelections: selections,
        notes: input.notes,
      };
    });
  }

  private resolveModifierSelections(
    product: CatalogProduct,
    optionIds: string[],
  ): OrderItemModifierSelection[] {
    const optionById = new Map<string, CatalogModifierOption>();
    const modifierByOptionId = new Map<string, CatalogModifier>();

    for (const modifier of product.modifiers) {
      for (const option of modifier.options) {
        optionById.set(option.id, option);
        modifierByOptionId.set(option.id, modifier);
      }
    }

    const selections: OrderItemModifierSelection[] = [];
    const selectedModifierIds = new Map<string, number>();

    for (const rawId of optionIds) {
      const optionId = Uuid.ensure(rawId, 'modifierOptionId');
      const option = optionById.get(optionId);
      if (!option) {
        throw new DomainValidationError(
          `Option "${optionId}" is not available for product "${product.name}"`,
        );
      }
      const modifier = modifierByOptionId.get(optionId)!;
      const count = selectedModifierIds.get(modifier.id) ?? 0;
      if (modifier.selectionType === 'single' && count >= 1) {
        throw new DomainValidationError(
          `Modifier "${modifier.name}" only allows one selection`,
        );
      }
      selectedModifierIds.set(modifier.id, count + 1);
      selections.push({
        modifierId: modifier.id,
        modifierName: modifier.name,
        optionId: option.id,
        optionName: option.name,
        optionPriceCents: option.priceCents,
      });
    }

    return selections;
  }

  private validateRequiredModifiers(
    product: CatalogProduct,
    selections: OrderItemModifierSelection[],
  ): void {
    const selectedModifierIds = new Set(selections.map((s) => s.modifierId));
    for (const modifier of product.modifiers) {
      if (modifier.required && !selectedModifierIds.has(modifier.id)) {
        throw new DomainValidationError(
          `Modifier "${modifier.name}" is required for product "${product.name}"`,
        );
      }
    }
  }
}
