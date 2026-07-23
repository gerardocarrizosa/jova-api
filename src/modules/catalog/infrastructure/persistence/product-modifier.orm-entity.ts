import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

import { ModifierOrmEntity } from './modifier.orm-entity';
import { ProductOrmEntity } from './product.orm-entity';

@Entity('product_modifiers')
export class ProductModifierOrmEntity {
  @PrimaryColumn('uuid')
  productId: string;

  @ManyToOne(() => ProductOrmEntity, (product) => product.productModifiers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product: ProductOrmEntity;

  @PrimaryColumn('uuid')
  modifierId: string;

  @ManyToOne(() => ModifierOrmEntity, (modifier) => modifier.id)
  @JoinColumn({ name: 'modifier_id' })
  modifier: ModifierOrmEntity;

  @Column({ type: 'integer', default: 0 })
  sortOrder: number;
}
