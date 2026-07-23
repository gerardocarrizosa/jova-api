import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ModifierOrmEntity } from './modifier.orm-entity';

@Entity('modifier_options')
export class ModifierOptionOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  modifierId: string;

  @ManyToOne(() => ModifierOrmEntity, (modifier) => modifier.options, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'modifier_id' })
  modifier: ModifierOrmEntity;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'integer' })
  priceCents: number;

  @Column({ type: 'integer', default: 0 })
  sortOrder: number;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz', nullable: true })
  deletedAt: Date | null;
}
