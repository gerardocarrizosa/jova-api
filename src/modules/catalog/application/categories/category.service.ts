import { Inject, Injectable } from '@nestjs/common';

import { ConflictError, NotFoundError } from '@shared/domain/domain-error';

import { Category } from '../../domain/category';
import type { CategoryRepository } from '../../domain/category.repository';
import { CATEGORY_REPOSITORY } from '../../domain/category.repository';
import type { ProductRepository } from '../../domain/product.repository';
import { PRODUCT_REPOSITORY } from '../../domain/product.repository';
import { CategoryView, toCategoryView } from '../views';
import {
  CreateCategoryCommand,
  UpdateCategoryCommand,
} from './category.commands';

@Injectable()
export class CategoryService {
  constructor(
    @Inject(CATEGORY_REPOSITORY)
    private readonly categories: CategoryRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}

  async list(includeInactive: boolean): Promise<CategoryView[]> {
    const categories = await this.categories.findAll(includeInactive);
    return categories.map(toCategoryView);
  }

  async getById(id: string): Promise<CategoryView> {
    return toCategoryView(await this.load(id));
  }

  async create(command: CreateCategoryCommand): Promise<CategoryView> {
    const category = Category.create(command.name);
    await this.ensureNameAvailable(category.name);
    await this.categories.save(category);
    return toCategoryView(category);
  }

  async update(command: UpdateCategoryCommand): Promise<CategoryView> {
    const category = await this.load(command.id);
    if (command.name !== undefined) {
      category.rename(command.name);
      await this.ensureNameAvailable(category.name, category.id);
    }
    if (command.active !== undefined) {
      category.setActive(command.active);
    }
    await this.categories.save(category);
    return toCategoryView(category);
  }

  async remove(id: string): Promise<void> {
    await this.load(id);
    const productCount = await this.products.countByCategory(id);
    if (productCount > 0) {
      throw new ConflictError(
        `Cannot delete category with ${productCount} product(s); reassign or delete them first`,
      );
    }
    await this.categories.softDelete(id);
  }

  private async load(id: string): Promise<Category> {
    const category = await this.categories.findById(id);
    if (!category) {
      throw new NotFoundError('Category', id);
    }
    return category;
  }

  private async ensureNameAvailable(
    name: string,
    ignoreId?: string,
  ): Promise<void> {
    const existing = await this.categories.findByName(name);
    if (existing && existing.id !== ignoreId) {
      throw new ConflictError(`Category "${name}" already exists`);
    }
  }
}
