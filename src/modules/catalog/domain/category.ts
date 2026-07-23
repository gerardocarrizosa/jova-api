import { DomainValidationError } from '@shared/domain/domain-error';
import { Uuid } from '@shared/domain/uuid';

interface CategoryProps {
  id: string;
  name: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class Category {
  readonly id: string;
  private _name: string;
  private _active: boolean;
  readonly createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: CategoryProps) {
    this.id = props.id;
    this._name = props.name;
    this._active = props.active;
    this.createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
  }

  get name(): string {
    return this._name;
  }

  get active(): boolean {
    return this._active;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  static create(name: string): Category {
    const now = new Date();
    return new Category({
      id: Uuid.create(),
      name: Category.ensureValidName(name),
      active: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  static restore(props: CategoryProps): Category {
    return new Category(props);
  }

  rename(name: string): void {
    this._name = Category.ensureValidName(name);
    this.touch();
  }

  setActive(active: boolean): void {
    this._active = active;
    this.touch();
  }

  private touch(): void {
    this._updatedAt = new Date();
  }

  private static ensureValidName(name: string): string {
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 100) {
      throw new DomainValidationError(
        'Category name must be between 2 and 100 characters',
      );
    }
    return trimmed;
  }
}
