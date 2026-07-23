import { ModifierOptionInput } from '../../domain/modifier';

export interface CreateModifierCommand {
  name: string;
  selectionType: 'single' | 'multiple';
  required: boolean;
  active: boolean;
  options: ModifierOptionInput[];
}

export interface UpdateModifierCommand {
  id: string;
  name: string;
  selectionType: 'single' | 'multiple';
  required: boolean;
  active: boolean;
  options: ModifierOptionInput[];
}

export interface SetModifierStatusCommand {
  id: string;
  active: boolean;
}
