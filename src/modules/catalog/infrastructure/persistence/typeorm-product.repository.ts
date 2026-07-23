import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PaginatedResult, paginate } from '@shared/application/pagination';

import { Product } from '../../domain/product';
import {
  ProductFilter,
  ProductRepository,
} from '../../domain/product.repository';
import { ProductMapper } from './catalog.mappers';
import { ProductOrmEntity } from './product.orm-entity';

@Injectable()
export class TypeOrmProductRepository implements ProductRepository {
  constructor(
    @InjectRepository(ProductOrmEntity)
    private readonly repository: Repository<ProductOrmEntity>,
  ) {}

  async search(filter: ProductFilter): Promise<PaginatedResult<Product>> {
    const query = this.repository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.images', 'image')
      .leftJoinAndSelect('product.productModifiers', 'productModifier')
      .orderBy('product.name', 'ASC')
      .addOrderBy('image.sortOrder', 'ASC')
      .addOrderBy('productModifier.sortOrder', 'ASC');

    if (filter.search) {
      query.andWhere('product.name ILIKE :search', {
        search: `%${filter.search}%`,
      });
    }
    if (filter.categoryId) {
      query.andWhere('product.categoryId = :categoryId', {
        categoryId: filter.categoryId,
      });
    }
    if (filter.active !== undefined) {
      query.andWhere('product.active = :active', { active: filter.active });
    }

    query.skip((filter.page - 1) * filter.limit).take(filter.limit);

    const [entities, total] = await query.getManyAndCount();
    return paginate(
      entities.map((entity) => ProductMapper.toDomain(entity)),
      total,
      filter,
    );
  }

  async findById(id: string): Promise<Product | null> {
    const entity = await this.repository.findOne({
      where: { id },
      relations: { images: true, productModifiers: true },
    });
    return entity ? ProductMapper.toDomain(entity) : null;
  }

  async countByCategory(categoryId: string): Promise<number> {
    return this.repository.countBy({ categoryId });
  }

  async save(product: Product): Promise<void> {
    await this.repository.save(ProductMapper.toOrm(product));
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
