import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CategoryService } from './application/categories/category.service';
import { FILE_STORAGE } from './application/ports/file-storage.port';
import { ModifierService } from './application/modifiers/modifier.service';
import { ProductService } from './application/products/product.service';
import { CATEGORY_REPOSITORY } from './domain/category.repository';
import { MODIFIER_REPOSITORY } from './domain/modifier.repository';
import { PRODUCT_REPOSITORY } from './domain/product.repository';
import { CategoryOrmEntity } from './infrastructure/persistence/category.orm-entity';
import { ModifierOptionOrmEntity } from './infrastructure/persistence/modifier-option.orm-entity';
import { ModifierOrmEntity } from './infrastructure/persistence/modifier.orm-entity';
import { ProductImageOrmEntity } from './infrastructure/persistence/product-image.orm-entity';
import { ProductModifierOrmEntity } from './infrastructure/persistence/product-modifier.orm-entity';
import { ProductOrmEntity } from './infrastructure/persistence/product.orm-entity';
import { TypeOrmCategoryRepository } from './infrastructure/persistence/typeorm-category.repository';
import { TypeOrmModifierRepository } from './infrastructure/persistence/typeorm-modifier.repository';
import { TypeOrmProductRepository } from './infrastructure/persistence/typeorm-product.repository';
import { LocalDiskFileStorage } from './infrastructure/storage/local-disk-file-storage';
import { CategoriesController } from './presentation/categories.controller';
import { ModifiersController } from './presentation/modifiers.controller';
import { ProductsController } from './presentation/products.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CategoryOrmEntity,
      ModifierOrmEntity,
      ModifierOptionOrmEntity,
      ProductOrmEntity,
      ProductImageOrmEntity,
      ProductModifierOrmEntity,
    ]),
  ],
  controllers: [CategoriesController, ModifiersController, ProductsController],
  providers: [
    CategoryService,
    ModifierService,
    ProductService,
    { provide: CATEGORY_REPOSITORY, useClass: TypeOrmCategoryRepository },
    { provide: MODIFIER_REPOSITORY, useClass: TypeOrmModifierRepository },
    { provide: PRODUCT_REPOSITORY, useClass: TypeOrmProductRepository },
    { provide: FILE_STORAGE, useClass: LocalDiskFileStorage },
  ],
  exports: [CATEGORY_REPOSITORY, MODIFIER_REPOSITORY, PRODUCT_REPOSITORY],
})
export class CatalogModule {}
