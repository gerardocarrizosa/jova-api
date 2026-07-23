import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Category } from '../../domain/category';
import { CategoryRepository } from '../../domain/category.repository';
import { CategoryMapper } from './catalog.mappers';
import { CategoryOrmEntity } from './category.orm-entity';

@Injectable()
export class TypeOrmCategoryRepository implements CategoryRepository {
  constructor(
    @InjectRepository(CategoryOrmEntity)
    private readonly repository: Repository<CategoryOrmEntity>,
  ) {}

  async findAll(includeInactive: boolean): Promise<Category[]> {
    const entities = await this.repository.find({
      where: includeInactive ? {} : { active: true },
      order: { name: 'ASC' },
    });
    return entities.map((entity) => CategoryMapper.toDomain(entity));
  }

  async findById(id: string): Promise<Category | null> {
    const entity = await this.repository.findOneBy({ id });
    return entity ? CategoryMapper.toDomain(entity) : null;
  }

  async findByName(name: string): Promise<Category | null> {
    const entity = await this.repository
      .createQueryBuilder('category')
      .where('LOWER(category.name) = LOWER(:name)', { name })
      .getOne();
    return entity ? CategoryMapper.toDomain(entity) : null;
  }

  async save(category: Category): Promise<void> {
    await this.repository.save(CategoryMapper.toOrm(category));
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
