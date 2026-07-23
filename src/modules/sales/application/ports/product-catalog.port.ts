export interface CatalogModifierOption {
  id: string;
  name: string;
  priceCents: number;
}

export interface CatalogModifier {
  id: string;
  name: string;
  selectionType: 'single' | 'multiple';
  required: boolean;
  options: CatalogModifierOption[];
}

export interface CatalogProduct {
  id: string;
  name: string;
  priceCents: number;
  active: boolean;
  modifiers: CatalogModifier[];
}

export const PRODUCT_CATALOG = Symbol('ProductCatalog');

/**
 * Vista de solo lectura del catálogo para el módulo de ventas.
 * Sales no importa entidades de Catalog; se comunica por este puerto.
 */
export interface ProductCatalog {
  findByIds(ids: string[]): Promise<CatalogProduct[]>;
}
