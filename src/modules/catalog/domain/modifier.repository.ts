import { Modifier } from './modifier';

export const MODIFIER_REPOSITORY = Symbol('ModifierRepository');

export interface ModifierRepository {
  findAll(activeOnly?: boolean): Promise<Modifier[]>;
  findById(id: string): Promise<Modifier | null>;
  findByIds(ids: string[]): Promise<Modifier[]>;
  save(modifier: Modifier): Promise<void>;
  softDelete(id: string): Promise<void>;
}
