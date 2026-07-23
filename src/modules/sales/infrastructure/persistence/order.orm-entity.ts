import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  OneToOne,
  PrimaryColumn,
} from 'typeorm';

import { OrderStatus } from '../../domain/order';
import { OrderItemOrmEntity } from './order-item.orm-entity';
import { PaymentOrmEntity } from './payment.orm-entity';

@Entity('orders')
export class OrderOrmEntity {
  /** UUID generado por el cliente (idempotencia). */
  @PrimaryColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ type: 'integer' })
  folio: number;

  @Column({ type: 'integer' })
  totalCents: number;

  @Column({ type: 'varchar', length: 20, default: OrderStatus.Completed })
  status: OrderStatus;

  @Column({ type: 'uuid' })
  createdByUserId: string;

  @OneToMany(() => OrderItemOrmEntity, (item) => item.order, {
    cascade: true,
    eager: true,
  })
  items: OrderItemOrmEntity[];

  @OneToOne(() => PaymentOrmEntity, (payment) => payment.order, {
    cascade: true,
    eager: true,
  })
  payment: PaymentOrmEntity;

  @Index()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
