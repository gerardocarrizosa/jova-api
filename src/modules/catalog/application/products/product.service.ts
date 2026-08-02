import { Inject, Injectable } from '@nestjs/common';

import { PaginatedResult } from '@shared/application/pagination';
import { NotFoundError } from '@shared/domain/domain-error';
import { Money } from '@shared/domain/money';

import type { CategoryRepository } from '../../domain/category.repository';
import { CATEGORY_REPOSITORY } from '../../domain/category.repository';
import { Modifier } from '../../domain/modifier';
import type { ModifierRepository } from '../../domain/modifier.repository';
import { MODIFIER_REPOSITORY } from '../../domain/modifier.repository';
import { Product } from '../../domain/product';
import type { ProductRepository } from '../../domain/product.repository';
import { PRODUCT_REPOSITORY } from '../../domain/product.repository';
import type { FileStorage } from '../ports/file-storage.port';
import { FILE_STORAGE } from '../ports/file-storage.port';
import { ProductView, toProductView } from '../views';
import {
  ConfirmImageUploadCommand,
  CreateProductCommand,
  RequestImageUploadCommand,
  SearchProductsCommand,
  UpdateProductCommand,
  UpdateProductModifiersCommand,
} from './product.commands';

const PRODUCT_IMAGE_FOLDER = 'products';

@Injectable()
export class ProductService {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(CATEGORY_REPOSITORY)
    private readonly categories: CategoryRepository,
    @Inject(MODIFIER_REPOSITORY)
    private readonly modifiers: ModifierRepository,
    @Inject(FILE_STORAGE) private readonly files: FileStorage,
  ) {}

  async search(
    command: SearchProductsCommand,
  ): Promise<PaginatedResult<ProductView>> {
    const result = await this.products.search(command);
    const assignedIds = [
      ...new Set(
        result.items.flatMap((product) =>
          product.assignedModifiers.map((assignment) => assignment.modifierId),
        ),
      ),
    ];
    const modifiers = await this.modifiers.findByIds(assignedIds);
    const modifierById = new Map(modifiers.map((m) => [m.id, m]));
    return {
      ...result,
      items: result.items.map((product) => {
        const assigned = product.assignedModifiers
          .map((assignment) => modifierById.get(assignment.modifierId))
          .filter((m): m is Modifier => m !== undefined);
        return toProductView(product, assigned, (path) =>
          this.files.resolveUrl(path),
        );
      }),
    };
  }

  async getById(id: string): Promise<ProductView> {
    const product = await this.load(id);
    const assigned = await this.loadAssignedModifiers(product);
    return toProductView(product, assigned, (path) =>
      this.files.resolveUrl(path),
    );
  }

  async create(command: CreateProductCommand): Promise<ProductView> {
    await this.ensureCategoryExists(command.categoryId);
    await this.ensureModifiersExist(command.modifierIds);
    const product = Product.create({
      name: command.name,
      description: command.description,
      categoryId: command.categoryId,
      price: Money.fromCents(command.priceCents),
      modifierIds: command.modifierIds,
    });
    await this.products.save(product);
    const assigned = await this.loadAssignedModifiers(product);
    return toProductView(product, assigned, (path) =>
      this.files.resolveUrl(path),
    );
  }

  async update(command: UpdateProductCommand): Promise<ProductView> {
    const product = await this.load(command.id);
    await this.ensureCategoryExists(command.categoryId);
    await this.ensureModifiersExist(command.modifierIds);
    product.update({
      name: command.name,
      description: command.description,
      categoryId: command.categoryId,
      price: Money.fromCents(command.priceCents),
      modifierIds: command.modifierIds,
    });
    await this.products.save(product);
    const assigned = await this.loadAssignedModifiers(product);
    return toProductView(product, assigned, (path) =>
      this.files.resolveUrl(path),
    );
  }

  async setActive(id: string, active: boolean): Promise<ProductView> {
    const product = await this.load(id);
    product.setActive(active);
    await this.products.save(product);
    const assigned = await this.loadAssignedModifiers(product);
    return toProductView(product, assigned, (path) =>
      this.files.resolveUrl(path),
    );
  }

  async remove(id: string): Promise<void> {
    await this.load(id);
    await this.products.softDelete(id);
  }

  async updateModifiers(
    command: UpdateProductModifiersCommand,
  ): Promise<ProductView> {
    const product = await this.load(command.productId);
    await this.ensureModifiersExist(command.modifierIds);
    product.assignModifiers(command.modifierIds);
    await this.products.save(product);
    const assigned = await this.loadAssignedModifiers(product);
    return toProductView(product, assigned, (path) =>
      this.files.resolveUrl(path),
    );
  }

  async requestImageUpload(
    command: RequestImageUploadCommand,
  ): Promise<{ path: string; uploadUrl: string }> {
    await this.load(command.productId);
    return this.files.initiateUpload(
      command.originalName,
      PRODUCT_IMAGE_FOLDER,
      command.contentType,
    );
  }

  async confirmImageUpload(
    command: ConfirmImageUploadCommand,
  ): Promise<ProductView> {
    const product = await this.load(command.productId);
    product.addImage(command.path);
    await this.products.save(product);
    const assigned = await this.loadAssignedModifiers(product);
    return toProductView(product, assigned, (path) =>
      this.files.resolveUrl(path),
    );
  }

  async removeImage(productId: string, imageId: string): Promise<ProductView> {
    const product = await this.load(productId);
    const removed = product.removeImage(imageId);
    await this.products.save(product);
    await this.files.delete(removed.path);
    const assigned = await this.loadAssignedModifiers(product);
    return toProductView(product, assigned);
  }

  private async load(id: string): Promise<Product> {
    const product = await this.products.findById(id);
    if (!product) {
      throw new NotFoundError('Product', id);
    }
    return product;
  }

  private async ensureCategoryExists(categoryId: string): Promise<void> {
    const category = await this.categories.findById(categoryId);
    if (!category) {
      throw new NotFoundError('Category', categoryId);
    }
  }

  private async ensureModifiersExist(modifierIds?: string[]): Promise<void> {
    if (!modifierIds || modifierIds.length === 0) return;
    const modifiers = await this.modifiers.findByIds(modifierIds);
    const foundIds = new Set(modifiers.map((m) => m.id));
    const missing = modifierIds.find((id) => !foundIds.has(id));
    if (missing) {
      throw new NotFoundError('Modifier', missing);
    }
  }

  private async loadAssignedModifiers(product: Product): Promise<Modifier[]> {
    if (product.assignedModifiers.length === 0) return [];
    const ids = product.assignedModifiers.map((a) => a.modifierId);
    const modifiers = await this.modifiers.findByIds(ids);
    const byId = new Map(modifiers.map((m) => [m.id, m]));
    return product.assignedModifiers
      .map((a) => byId.get(a.modifierId))
      .filter((m): m is Modifier => m !== undefined);
  }
}
