import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';

import { OrderItemModifierOrmEntity } from './order-item-modifier.orm-entity';
import { OrderOrmEntity } from './order.orm-entity';

@Entity('order_items')
export class OrderItemOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  orderId: string;

  @ManyToOne(() => OrderOrmEntity, (order) => order.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'order_id' })
  order: OrderOrmEntity;

  /** Snapshot: sin FK dura a products, para no romper el historial si el producto se elimina. */
  @Index()
  @Column({ type: 'uuid' })
  productId: string;

  @Column({ type: 'varchar', length: 150 })
  productName: string;

  @Column({ type: 'integer' })
  unitPriceCents: number;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ type: 'integer' })
  subtotalCents: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(
    () => OrderItemModifierOrmEntity,
    (modifier) => modifier.orderItem,
    {
      cascade: true,
      eager: true,
    },
  )
  modifiers: OrderItemModifierOrmEntity[];
}
