import { Inject, Injectable } from '@nestjs/common';

import { NotFoundError } from '@shared/domain/domain-error';

import { Modifier } from '../../domain/modifier';
import type { ModifierRepository } from '../../domain/modifier.repository';
import { MODIFIER_REPOSITORY } from '../../domain/modifier.repository';
import { ModifierView, toModifierView } from '../views';
import {
  CreateModifierCommand,
  SetModifierStatusCommand,
  UpdateModifierCommand,
} from './modifier.commands';

@Injectable()
export class ModifierService {
  constructor(
    @Inject(MODIFIER_REPOSITORY)
    private readonly modifiers: ModifierRepository,
  ) {}

  async list(activeOnly = false): Promise<ModifierView[]> {
    const modifiers = await this.modifiers.findAll(activeOnly);
    return modifiers.map(toModifierView);
  }

  async getById(id: string): Promise<ModifierView> {
    return toModifierView(await this.load(id));
  }

  async create(command: CreateModifierCommand): Promise<ModifierView> {
    const modifier = Modifier.create({
      name: command.name,
      selectionType: command.selectionType,
      required: command.required,
      active: command.active,
      options: command.options,
    });
    await this.modifiers.save(modifier);
    return toModifierView(modifier);
  }

  async update(command: UpdateModifierCommand): Promise<ModifierView> {
    const modifier = await this.load(command.id);
    modifier.update({
      name: command.name,
      selectionType: command.selectionType,
      required: command.required,
      active: command.active,
      options: command.options,
    });
    await this.modifiers.save(modifier);
    return toModifierView(modifier);
  }

  async setActive(command: SetModifierStatusCommand): Promise<ModifierView> {
    const modifier = await this.load(command.id);
    modifier.setActive(command.active);
    await this.modifiers.save(modifier);
    return toModifierView(modifier);
  }

  async remove(id: string): Promise<void> {
    await this.load(id);
    await this.modifiers.softDelete(id);
  }

  private async load(id: string): Promise<Modifier> {
    const modifier = await this.modifiers.findById(id);
    if (!modifier) {
      throw new NotFoundError('Modifier', id);
    }
    return modifier;
  }
}
