import {
  DomainValidationError,
  NotFoundError,
} from '@shared/domain/domain-error';
import { Money } from '@shared/domain/money';
import { Uuid } from '@shared/domain/uuid';

export interface ProductImage {
  id: string;
  path: string;
  sortOrder: number;
  createdAt: Date;
}

export interface ProductModifierAssignment {
  modifierId: string;
  sortOrder: number;
}

interface ProductProps {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  price: Money;
  images: ProductImage[];
  assignedModifiers: ProductModifierAssignment[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateProductProps {
  name: string;
  description: string;
  categoryId: string;
  price: Money;
  modifierIds?: string[];
}

/** Agregado raíz del catálogo. Las imágenes solo se manipulan a través del producto. */
export class Product {
  readonly id: string;
  private _name: string;
  private _description: string;
  private _categoryId: string;
  private _price: Money;
  private _images: ProductImage[];
  private _assignedModifiers: ProductModifierAssignment[];
  private _active: boolean;
  readonly createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: ProductProps) {
    this.id = props.id;
    this._name = props.name;
    this._description = props.description;
    this._categoryId = props.categoryId;
    this._price = props.price;
    this._images = [...props.images].sort((a, b) => a.sortOrder - b.sortOrder);
    this._assignedModifiers = [...props.assignedModifiers].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    this._active = props.active;
    this.createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
  }

  get name(): string {
    return this._name;
  }

  get description(): string {
    return this._description;
  }

  get categoryId(): string {
    return this._categoryId;
  }

  get price(): Money {
    return this._price;
  }

  get images(): readonly ProductImage[] {
    return this._images;
  }

  get assignedModifiers(): readonly ProductModifierAssignment[] {
    return this._assignedModifiers;
  }

  get active(): boolean {
    return this._active;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  static create(props: UpdateProductProps): Product {
    const now = new Date();
    const product = new Product({
      id: Uuid.create(),
      name: Product.ensureValidName(props.name),
      description: props.description.trim(),
      categoryId: Uuid.ensure(props.categoryId, 'categoryId'),
      price: props.price,
      images: [],
      assignedModifiers: [],
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    if (props.modifierIds !== undefined) {
      product.assignModifiers(props.modifierIds);
    }
    return product;
  }

  static restore(props: ProductProps): Product {
    return new Product(props);
  }

  update(props: UpdateProductProps): void {
    this._name = Product.ensureValidName(props.name);
    this._description = props.description.trim();
    this._categoryId = Uuid.ensure(props.categoryId, 'categoryId');
    this._price = props.price;
    if (props.modifierIds !== undefined) {
      this.assignModifiers(props.modifierIds);
    }
    this.touch();
  }

  assignModifiers(modifierIds: string[]): void {
    const uniqueIds = new Set<string>();
    modifierIds.forEach((id) => {
      const ensured = Uuid.ensure(id, 'modifierId');
      if (uniqueIds.has(ensured)) {
        throw new DomainValidationError(
          `Duplicate modifier assignment: "${ensured}"`,
        );
      }
      uniqueIds.add(ensured);
    });
    this._assignedModifiers = Array.from(uniqueIds).map(
      (modifierId, index) => ({
        modifierId,
        sortOrder: index,
      }),
    );
    this.touch();
  }

  reorderModifiers(orderedIds: string[]): void {
    const currentIds = new Set(
      this._assignedModifiers.map((a) => a.modifierId),
    );
    const ordered = orderedIds.map((id) => Uuid.ensure(id, 'modifierId'));
    if (
      ordered.length !== currentIds.size ||
      ordered.some((id) => !currentIds.has(id))
    ) {
      throw new DomainValidationError(
        'reorderModifiers must include exactly the currently assigned modifier ids',
      );
    }
    this._assignedModifiers = ordered.map((modifierId, index) => ({
      modifierId,
      sortOrder: index,
    }));
    this.touch();
  }

  setActive(active: boolean): void {
    this._active = active;
    this.touch();
  }

  addImage(path: string): ProductImage {
    const image: ProductImage = {
      id: Uuid.create(),
      path,
      sortOrder:
        this._images.length > 0
          ? Math.max(...this._images.map((i) => i.sortOrder)) + 1
          : 0,
      createdAt: new Date(),
    };
    this._images.push(image);
    this.touch();
    return image;
  }

  removeImage(imageId: string): ProductImage {
    const index = this._images.findIndex((image) => image.id === imageId);
    if (index === -1) {
      throw new NotFoundError('Product image', imageId);
    }
    const [removed] = this._images.splice(index, 1);
    this.touch();
    return removed;
  }

  private touch(): void {
    this._updatedAt = new Date();
  }

  private static ensureValidName(name: string): string {
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 150) {
      throw new DomainValidationError(
        'Product name must be between 2 and 150 characters',
      );
    }
    return trimmed;
  }
}
