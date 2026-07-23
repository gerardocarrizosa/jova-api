import { PaginatedResult, PageQuery } from '@shared/application/pagination';

import { Product } from './product';

export interface ProductFilter extends PageQuery {
  search?: string;
  categoryId?: string;
  active?: boolean;
}

export const PRODUCT_REPOSITORY = Symbol('ProductRepository');

export interface ProductRepository {
  search(filter: ProductFilter): Promise<PaginatedResult<Product>>;
  findById(id: string): Promise<Product | null>;
  countByCategory(categoryId: string): Promise<number>;
  save(product: Product): Promise<void>;
  softDelete(id: string): Promise<void>;
}
