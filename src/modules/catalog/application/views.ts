import { Category } from '../domain/category';
import { Modifier } from '../domain/modifier';
import { Product } from '../domain/product';

export interface CategoryView {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImageView {
  id: string;
  url: string;
  sortOrder: number;
}

export interface ModifierOptionView {
  id: string;
  name: string;
  priceCents: number;
  price: number;
  sortOrder: number;
}

export interface ModifierView {
  id: string;
  name: string;
  selectionType: 'single' | 'multiple';
  required: boolean;
  active: boolean;
  options: ModifierOptionView[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductModifierView {
  modifierId: string;
  name: string;
  selectionType: 'single' | 'multiple';
  required: boolean;
  sortOrder: number;
  options: ModifierOptionView[];
}

export interface ProductView {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  priceCents: number;
  price: number;
  images: ProductImageView[];
  modifiers: ProductModifierView[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export function toCategoryView(category: Category): CategoryView {
  return {
    id: category.id,
    name: category.name,
    active: category.active,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export function toModifierView(modifier: Modifier): ModifierView {
  return {
    id: modifier.id,
    name: modifier.name,
    selectionType: modifier.selectionType,
    required: modifier.required,
    active: modifier.active,
    options: modifier.options.map((option) => ({
      id: option.id,
      name: option.name,
      priceCents: option.priceCents,
      price: option.priceCents / 100,
      sortOrder: option.sortOrder,
    })),
    createdAt: modifier.createdAt.toISOString(),
    updatedAt: modifier.updatedAt.toISOString(),
  };
}

export function toProductView(
  product: Product,
  assignedModifiers: Modifier[] = [],
  resolveImageUrl?: (path: string) => string,
): ProductView {
  const assignmentOrder = new Map(
    product.assignedModifiers.map((a) => [a.modifierId, a.sortOrder]),
  );
  const sortedModifiers = [...assignedModifiers].sort(
    (a, b) =>
      (assignmentOrder.get(a.id) ?? 0) - (assignmentOrder.get(b.id) ?? 0),
  );

  return {
    id: product.id,
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    priceCents: product.price.cents,
    price: product.price.toDecimal(),
    images: product.images.map((image) => ({
      id: image.id,
      url: resolveImageUrl ? resolveImageUrl(image.path) : image.path,
      sortOrder: image.sortOrder,
    })),
    modifiers: sortedModifiers.map((modifier) => ({
      modifierId: modifier.id,
      name: modifier.name,
      selectionType: modifier.selectionType,
      required: modifier.required,
      sortOrder: assignmentOrder.get(modifier.id) ?? 0,
      options: modifier.options.map((option) => ({
        id: option.id,
        name: option.name,
        priceCents: option.priceCents,
        price: option.priceCents / 100,
        sortOrder: option.sortOrder,
      })),
    })),
    active: product.active,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}
