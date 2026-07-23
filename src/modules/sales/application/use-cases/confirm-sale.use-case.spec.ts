import { randomUUID } from 'node:crypto';

import {
  DomainValidationError,
  NotFoundError,
} from '@shared/domain/domain-error';

import { Order } from '../../domain/order';
import type { OrderRepository } from '../../domain/order.repository';
import { PaymentMethod } from '../../domain/payment-method';
import type { FolioGenerator } from '../ports/folio-generator.port';
import type {
  CatalogProduct,
  ProductCatalog,
} from '../ports/product-catalog.port';
import { ConfirmSaleUseCase } from './confirm-sale.use-case';

class InMemoryOrderRepository implements OrderRepository {
  readonly saved = new Map<string, Order>();
  saveCalls = 0;

  findById(id: string): Promise<Order | null> {
    return Promise.resolve(this.saved.get(id) ?? null);
  }

  save(order: Order): Promise<void> {
    this.saveCalls += 1;
    this.saved.set(order.id, order);
    return Promise.resolve();
  }

  history(): never {
    throw new Error('not used in this test');
  }
}

class SequentialFolioGenerator implements FolioGenerator {
  private current = 1000;
  next(): Promise<number> {
    return Promise.resolve(this.current++);
  }
}

class FakeCatalog implements ProductCatalog {
  constructor(private readonly products: CatalogProduct[]) {}
  findByIds(ids: string[]): Promise<CatalogProduct[]> {
    return Promise.resolve(this.products.filter((p) => ids.includes(p.id)));
  }
}

describe('ConfirmSaleUseCase', () => {
  const productId = randomUUID();
  const userId = randomUUID();

  function build(catalogProducts: CatalogProduct[]) {
    const orders = new InMemoryOrderRepository();
    const folios = new SequentialFolioGenerator();
    const catalog = new FakeCatalog(catalogProducts);
    const useCase = new ConfirmSaleUseCase(orders, folios, catalog);
    return { orders, useCase };
  }

  const milkOptionId = randomUUID();
  const sugarOptionId = randomUUID();
  const modifierIds = {
    milk: randomUUID(),
    sugar: randomUUID(),
  };

  const activeProduct: CatalogProduct = {
    id: productId,
    name: 'Latte',
    priceCents: 4500,
    active: true,
    modifiers: [],
  };

  const productWithModifiers: CatalogProduct = {
    id: productId,
    name: 'Dirty Matcha',
    priceCents: 6500,
    active: true,
    modifiers: [
      {
        id: modifierIds.milk,
        name: 'Tipo de leche',
        selectionType: 'single',
        required: true,
        options: [
          { id: milkOptionId, name: 'Entera', priceCents: 0 },
          { id: randomUUID(), name: 'Almendra', priceCents: 1500 },
        ],
      },
      {
        id: modifierIds.sugar,
        name: 'Extras',
        selectionType: 'multiple',
        required: false,
        options: [{ id: sugarOptionId, name: 'Extra azúcar', priceCents: 300 }],
      },
    ],
  };

  it('creates a new sale using the server-side price (ignores any client price)', async () => {
    const { useCase } = build([activeProduct]);
    const result = await useCase.execute({
      id: randomUUID(),
      items: [{ productId, quantity: 2 }],
      paymentMethod: PaymentMethod.Cash,
      amountReceivedCents: 10000,
      createdByUserId: userId,
    });

    expect(result.alreadyExisted).toBe(false);
    expect(result.sale.folio).toBe(1000);
    expect(result.sale.totalCents).toBe(9000);
    expect(result.sale.items[0].unitPriceCents).toBe(4500);
    expect(result.sale.payment.changeCents).toBe(1000);
  });

  it('is idempotent: resending the same id returns the existing sale without re-saving', async () => {
    const { orders, useCase } = build([activeProduct]);
    const id = randomUUID();
    const input = {
      id,
      items: [{ productId, quantity: 2 }],
      paymentMethod: PaymentMethod.Cash,
      amountReceivedCents: 10000,
      createdByUserId: userId,
    };

    const first = await useCase.execute(input);
    const second = await useCase.execute(input);

    expect(first.alreadyExisted).toBe(false);
    expect(second.alreadyExisted).toBe(true);
    expect(second.sale.folio).toBe(first.sale.folio);
    expect(orders.saveCalls).toBe(1);
  });

  it('rejects a sale referencing an inactive product', async () => {
    const { useCase } = build([{ ...activeProduct, active: false }]);
    await expect(
      useCase.execute({
        id: randomUUID(),
        items: [{ productId, quantity: 1 }],
        paymentMethod: PaymentMethod.Card,
        createdByUserId: userId,
      }),
    ).rejects.toThrow(DomainValidationError);
  });

  it('rejects a sale referencing an unknown product', async () => {
    const { useCase } = build([]);
    await expect(
      useCase.execute({
        id: randomUUID(),
        items: [{ productId, quantity: 1 }],
        paymentMethod: PaymentMethod.Card,
        createdByUserId: userId,
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it('resolves a concurrent duplicate (save fails but the row exists) idempotently', async () => {
    const { orders, useCase } = build([activeProduct]);
    const id = randomUUID();
    const input = {
      id,
      items: [{ productId, quantity: 1 }],
      paymentMethod: PaymentMethod.Card,
      createdByUserId: userId,
    };

    // Simula la carrera: el unique constraint rechaza el save, pero la fila ya está.
    const existing = await useCase.execute(input);
    jest.spyOn(orders, 'findById').mockResolvedValueOnce(null); // pasa el chequeo previo
    jest
      .spyOn(orders, 'save')
      .mockRejectedValueOnce(
        new Error('duplicate key value violates unique constraint'),
      );

    const result = await useCase.execute(input);
    expect(result.alreadyExisted).toBe(true);
    expect(result.sale.folio).toBe(existing.sale.folio);
  });

  it('adds selected modifier options to the unit price and stores snapshots', async () => {
    const { useCase } = build([productWithModifiers]);
    const result = await useCase.execute({
      id: randomUUID(),
      items: [
        {
          productId,
          quantity: 1,
          modifierOptionIds: [milkOptionId, sugarOptionId],
          notes: 'Sin hielo',
        },
      ],
      paymentMethod: PaymentMethod.Card,
      createdByUserId: userId,
    });

    const [line] = result.sale.items;
    expect(line.unitPriceCents).toBe(6800); // 6500 + 300
    expect(line.subtotalCents).toBe(6800);
    expect(line.modifierSelections).toHaveLength(2);
    expect(line.notes).toBe('Sin hielo');
  });

  it('rejects a missing required modifier', async () => {
    const { useCase } = build([productWithModifiers]);
    await expect(
      useCase.execute({
        id: randomUUID(),
        items: [{ productId, quantity: 1, modifierOptionIds: [sugarOptionId] }],
        paymentMethod: PaymentMethod.Card,
        createdByUserId: userId,
      }),
    ).rejects.toThrow(DomainValidationError);
  });

  it('rejects multiple selections for a single modifier', async () => {
    const { useCase } = build([productWithModifiers]);
    const almondOptionId = productWithModifiers.modifiers[0].options[1].id;
    await expect(
      useCase.execute({
        id: randomUUID(),
        items: [
          {
            productId,
            quantity: 1,
            modifierOptionIds: [milkOptionId, almondOptionId],
          },
        ],
        paymentMethod: PaymentMethod.Card,
        createdByUserId: userId,
      }),
    ).rejects.toThrow(DomainValidationError);
  });

  it('rejects an unknown modifier option', async () => {
    const { useCase } = build([productWithModifiers]);
    await expect(
      useCase.execute({
        id: randomUUID(),
        items: [
          {
            productId,
            quantity: 1,
            modifierOptionIds: [milkOptionId, randomUUID()],
          },
        ],
        paymentMethod: PaymentMethod.Card,
        createdByUserId: userId,
      }),
    ).rejects.toThrow(DomainValidationError);
  });
});
