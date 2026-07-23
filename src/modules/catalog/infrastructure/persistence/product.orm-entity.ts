import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ProductImageOrmEntity } from './product-image.orm-entity';
import { ProductModifierOrmEntity } from './product-modifier.orm-entity';

@Entity('products')
export class ProductOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Index()
  @Column({ type: 'uuid' })
  categoryId: string;

  @Column({ type: 'integer' })
  priceCents: number;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @OneToMany(() => ProductImageOrmEntity, (image) => image.product, {
    cascade: true,
    eager: true,
  })
  images: ProductImageOrmEntity[];

  @OneToMany(() => ProductModifierOrmEntity, (pm) => pm.product, {
    cascade: true,
    eager: true,
    orphanedRowAction: 'delete',
  })
  productModifiers: ProductModifierOrmEntity[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz', nullable: true })
  deletedAt: Date | null;
}
