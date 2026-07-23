import { Money } from '@shared/domain/money';

import { Category } from '../../domain/category';
import { Modifier } from '../../domain/modifier';
import { Product } from '../../domain/product';
import { CategoryOrmEntity } from './category.orm-entity';
import { ModifierOptionOrmEntity } from './modifier-option.orm-entity';
import { ModifierOrmEntity } from './modifier.orm-entity';
import { ProductImageOrmEntity } from './product-image.orm-entity';
import { ProductModifierOrmEntity } from './product-modifier.orm-entity';
import { ProductOrmEntity } from './product.orm-entity';

export const CategoryMapper = {
  toDomain(entity: CategoryOrmEntity): Category {
    return Category.restore({
      id: entity.id,
      name: entity.name,
      active: entity.active,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    });
  },

  toOrm(category: Category): CategoryOrmEntity {
    const entity = new CategoryOrmEntity();
    entity.id = category.id;
    entity.name = category.name;
    entity.active = category.active;
    entity.createdAt = category.createdAt;
    entity.updatedAt = category.updatedAt;
    return entity;
  },
};

export const ModifierMapper = {
  toDomain(entity: ModifierOrmEntity): Modifier {
    return Modifier.restore({
      id: entity.id,
      name: entity.name,
      selectionType: entity.selectionType as 'single' | 'multiple',
      required: entity.required,
      active: entity.active,
      options: (entity.options ?? [])
        .filter((option) => option.deletedAt === null)
        .map((option) => ({
          id: option.id,
          name: option.name,
          priceCents: option.priceCents,
          sortOrder: option.sortOrder,
        }))
        .sort((a, b) => a.sortOrder - b.sortOrder),
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    });
  },

  toOrm(modifier: Modifier): ModifierOrmEntity {
    const entity = new ModifierOrmEntity();
    entity.id = modifier.id;
    entity.name = modifier.name;
    entity.selectionType = modifier.selectionType;
    entity.required = modifier.required;
    entity.active = modifier.active;
    entity.createdAt = modifier.createdAt;
    entity.updatedAt = modifier.updatedAt;
    entity.options = modifier.options.map((option) => {
      const optionEntity = new ModifierOptionOrmEntity();
      optionEntity.id = option.id;
      optionEntity.modifierId = modifier.id;
      optionEntity.name = option.name;
      optionEntity.priceCents = option.priceCents;
      optionEntity.sortOrder = option.sortOrder;
      optionEntity.active = true;
      return optionEntity;
    });
    return entity;
  },
};

export const ProductMapper = {
  toDomain(entity: ProductOrmEntity): Product {
    return Product.restore({
      id: entity.id,
      name: entity.name,
      description: entity.description,
      categoryId: entity.categoryId,
      price: Money.fromCents(entity.priceCents),
      images: (entity.images ?? []).map((image) => ({
        id: image.id,
        path: image.path,
        sortOrder: image.sortOrder,
        createdAt: image.createdAt,
      })),
      assignedModifiers: (entity.productModifiers ?? [])
        .map((assignment) => ({
          modifierId: assignment.modifierId,
          sortOrder: assignment.sortOrder,
        }))
        .sort((a, b) => a.sortOrder - b.sortOrder),
      active: entity.active,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    });
  },

  toOrm(product: Product): ProductOrmEntity {
    const entity = new ProductOrmEntity();
    entity.id = product.id;
    entity.name = product.name;
    entity.description = product.description;
    entity.categoryId = product.categoryId;
    entity.priceCents = product.price.cents;
    entity.active = product.active;
    entity.createdAt = product.createdAt;
    entity.updatedAt = product.updatedAt;
    entity.images = product.images.map((image) => {
      const imageEntity = new ProductImageOrmEntity();
      imageEntity.id = image.id;
      imageEntity.productId = product.id;
      imageEntity.path = image.path;
      imageEntity.sortOrder = image.sortOrder;
      imageEntity.createdAt = image.createdAt;
      return imageEntity;
    });
    entity.productModifiers = product.assignedModifiers.map((assignment) => {
      const assignmentEntity = new ProductModifierOrmEntity();
      assignmentEntity.productId = product.id;
      assignmentEntity.modifierId = assignment.modifierId;
      assignmentEntity.sortOrder = assignment.sortOrder;
      return assignmentEntity;
    });
    return entity;
  },
};
