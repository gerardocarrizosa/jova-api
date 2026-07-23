import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

import { OrderItemOrmEntity } from './order-item.orm-entity';

@Entity('order_item_modifiers')
export class OrderItemModifierOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  orderItemId: string;

  @ManyToOne(() => OrderItemOrmEntity, (item) => item.modifiers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'order_item_id' })
  orderItem: OrderItemOrmEntity;

  @Column({ type: 'uuid' })
  modifierId: string;

  @Column({ type: 'varchar', length: 150 })
  modifierName: string;

  @Column({ type: 'uuid' })
  optionId: string;

  @Column({ type: 'varchar', length: 150 })
  optionName: string;

  @Column({ type: 'integer' })
  optionPriceCents: number;
}
