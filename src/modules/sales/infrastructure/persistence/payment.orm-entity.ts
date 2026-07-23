import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
} from 'typeorm';

import { PaymentMethod } from '../../domain/payment-method';
import { OrderOrmEntity } from './order.orm-entity';

@Entity('payments')
export class PaymentOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  orderId: string;

  @OneToOne(() => OrderOrmEntity, (order) => order.payment, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'order_id' })
  order: OrderOrmEntity;

  @Column({ type: 'varchar', length: 20 })
  method: PaymentMethod;

  @Column({ type: 'integer' })
  amountCents: number;

  @Column({ type: 'integer', nullable: true })
  amountReceivedCents: number | null;

  @Column({ type: 'integer', nullable: true })
  changeCents: number | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
