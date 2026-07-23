import { DomainValidationError } from '@shared/domain/domain-error';
import { Money } from '@shared/domain/money';
import { Uuid } from '@shared/domain/uuid';

export type ModifierSelectionType = 'single' | 'multiple';

export interface ModifierOption {
  id: string;
  name: string;
  priceCents: number;
  sortOrder: number;
}

export interface ModifierOptionInput {
  id?: string;
  name: string;
  priceCents: number;
}

interface ModifierProps {
  id: string;
  name: string;
  selectionType: ModifierSelectionType;
  required: boolean;
  active: boolean;
  options: ModifierOption[];
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateModifierProps {
  name: string;
  selectionType: ModifierSelectionType;
  required: boolean;
  active: boolean;
  options: ModifierOptionInput[];
}

function isValidSelectionType(value: string): value is ModifierSelectionType {
  return value === 'single' || value === 'multiple';
}

/** Agregado raíz reutilizable de modificadores de producto. */
export class Modifier {
  readonly id: string;
  private _name: string;
  private _selectionType: ModifierSelectionType;
  private _required: boolean;
  private _active: boolean;
  private _options: ModifierOption[];
  readonly createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: ModifierProps) {
    this.id = props.id;
    this._name = props.name;
    this._selectionType = props.selectionType;
    this._required = props.required;
    this._active = props.active;
    this._options = [...props.options].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    this.createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
  }

  get name(): string {
    return this._name;
  }

  get selectionType(): ModifierSelectionType {
    return this._selectionType;
  }

  get required(): boolean {
    return this._required;
  }

  get active(): boolean {
    return this._active;
  }

  get options(): readonly ModifierOption[] {
    return this._options;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  static create(props: UpdateModifierProps): Modifier {
    const now = new Date();
    const options = Modifier.buildOptions(props.options);
    return new Modifier({
      id: Uuid.create(),
      name: Modifier.ensureValidName(props.name),
      selectionType: Modifier.ensureValidSelectionType(props.selectionType),
      required: props.required,
      active: props.active,
      options,
      createdAt: now,
      updatedAt: now,
    });
  }

  static restore(props: ModifierProps): Modifier {
    return new Modifier(props);
  }

  update(props: UpdateModifierProps): void {
    this._name = Modifier.ensureValidName(props.name);
    this._selectionType = Modifier.ensureValidSelectionType(
      props.selectionType,
    );
    this._required = props.required;
    this._active = props.active;
    this._options = Modifier.buildOptions(props.options);
    this.touch();
  }

  setActive(active: boolean): void {
    this._active = active;
    this.touch();
  }

  findOptionById(id: string): ModifierOption | undefined {
    return this._options.find((option) => option.id === id);
  }

  private touch(): void {
    this._updatedAt = new Date();
  }

  private static ensureValidName(name: string): string {
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 150) {
      throw new DomainValidationError(
        'Modifier name must be between 2 and 150 characters',
      );
    }
    return trimmed;
  }

  private static ensureValidSelectionType(
    value: string,
  ): ModifierSelectionType {
    if (!isValidSelectionType(value)) {
      throw new DomainValidationError(
        `selectionType must be "single" or "multiple", got "${value}"`,
      );
    }
    return value;
  }

  private static buildOptions(inputs: ModifierOptionInput[]): ModifierOption[] {
    if (inputs.length === 0) {
      throw new DomainValidationError(
        'A modifier must have at least one option',
      );
    }
    const names = new Set<string>();
    return inputs.map((input, index) => {
      const trimmed = input.name.trim();
      if (trimmed.length < 2 || trimmed.length > 150) {
        throw new DomainValidationError(
          `Modifier option name must be between 2 and 150 characters`,
        );
      }
      if (names.has(trimmed.toLowerCase())) {
        throw new DomainValidationError(
          `Duplicate modifier option name: "${trimmed}"`,
        );
      }
      names.add(trimmed.toLowerCase());
      Money.fromCents(input.priceCents); // validates non-negative
      return {
        id: input.id ?? Uuid.create(),
        name: trimmed,
        priceCents: input.priceCents,
        sortOrder: index,
      };
    });
  }
}
