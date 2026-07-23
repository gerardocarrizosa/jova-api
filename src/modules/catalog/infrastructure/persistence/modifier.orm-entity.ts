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

import { ModifierOptionOrmEntity } from './modifier-option.orm-entity';

@Entity('modifiers')
export class ModifierOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Index({ unique: true, where: '"deleted_at" IS NULL' })
  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 20 })
  selectionType: string;

  @Column({ type: 'boolean', default: false })
  required: boolean;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @OneToMany(() => ModifierOptionOrmEntity, (option) => option.modifier, {
    cascade: true,
    eager: true,
    orphanedRowAction: 'delete',
  })
  options: ModifierOptionOrmEntity[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz', nullable: true })
  deletedAt: Date | null;
}
