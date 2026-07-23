import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { Modifier } from '../../domain/modifier';
import { ModifierRepository } from '../../domain/modifier.repository';
import { ModifierMapper } from './catalog.mappers';
import { ModifierOrmEntity } from './modifier.orm-entity';

@Injectable()
export class TypeOrmModifierRepository implements ModifierRepository {
  constructor(
    @InjectRepository(ModifierOrmEntity)
    private readonly repository: Repository<ModifierOrmEntity>,
  ) {}

  async findAll(activeOnly = false): Promise<Modifier[]> {
    const entities = await this.repository.find({
      where: activeOnly ? { active: true } : {},
      order: { name: 'ASC' },
    });
    return entities.map((entity) => ModifierMapper.toDomain(entity));
  }

  async findById(id: string): Promise<Modifier | null> {
    const entity = await this.repository.findOne({ where: { id } });
    return entity ? ModifierMapper.toDomain(entity) : null;
  }

  async findByIds(ids: string[]): Promise<Modifier[]> {
    if (ids.length === 0) return [];
    const entities = await this.repository.find({
      where: { id: In(ids) },
    });
    return entities.map((entity) => ModifierMapper.toDomain(entity));
  }

  async save(modifier: Modifier): Promise<void> {
    await this.repository.save(ModifierMapper.toOrm(modifier));
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
