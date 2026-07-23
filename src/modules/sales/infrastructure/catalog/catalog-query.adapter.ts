import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import {
  CatalogModifier,
  CatalogModifierOption,
  CatalogProduct,
  ProductCatalog,
} from '../../application/ports/product-catalog.port';

interface ProductRow {
  id: string;
  name: string;
  price_cents: number;
  active: boolean;
}

interface ModifierRow {
  product_id: string;
  modifier_id: string;
  modifier_name: string;
  selection_type: string;
  required: boolean;
  option_id: string;
  option_name: string;
  option_price_cents: number;
  option_sort_order: number;
}

/**
 * Proyección de solo lectura sobre la tabla de productos del módulo Catalog.
 * Sales no importa el dominio de Catalog: solo lee lo que necesita para vender.
 */
@Injectable()
export class CatalogQueryAdapter implements ProductCatalog {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async findByIds(ids: string[]): Promise<CatalogProduct[]> {
    if (ids.length === 0) {
      return [];
    }
    const [productRows, modifierRows] = await Promise.all([
      this.dataSource.query<ProductRow[]>(
        `SELECT id, name, price_cents, active
           FROM products
          WHERE id = ANY($1) AND deleted_at IS NULL`,
        [ids],
      ),
      this.dataSource.query<ModifierRow[]>(
        `SELECT pm.product_id AS product_id,
                m.id AS modifier_id,
                m.name AS modifier_name,
                m.selection_type AS selection_type,
                m.required AS required,
                mo.id AS option_id,
                mo.name AS option_name,
                mo.price_cents AS option_price_cents,
                mo.sort_order AS option_sort_order
           FROM product_modifiers pm
           JOIN modifiers m ON m.id = pm.modifier_id
           JOIN modifier_options mo ON mo.modifier_id = m.id
          WHERE pm.product_id = ANY($1)
            AND m.deleted_at IS NULL
            AND m.active = true
            AND mo.deleted_at IS NULL
            AND mo.active = true
          ORDER BY pm.sort_order ASC, mo.sort_order ASC`,
        [ids],
      ),
    ]);

    const modifiersByProduct = this.groupModifiers(modifierRows);

    return productRows.map((row) => ({
      id: row.id,
      name: row.name,
      priceCents: Number(row.price_cents),
      active: row.active,
      modifiers: modifiersByProduct.get(row.id) ?? [],
    }));
  }

  private groupModifiers(rows: ModifierRow[]): Map<string, CatalogModifier[]> {
    const grouped = new Map<string, Map<string, CatalogModifier>>();

    for (const row of rows) {
      let productMap = grouped.get(row.product_id);
      if (!productMap) {
        productMap = new Map<string, CatalogModifier>();
        grouped.set(row.product_id, productMap);
      }

      let modifier = productMap.get(row.modifier_id);
      if (!modifier) {
        modifier = {
          id: row.modifier_id,
          name: row.modifier_name,
          selectionType: row.selection_type as 'single' | 'multiple',
          required: row.required,
          options: [],
        };
        productMap.set(row.modifier_id, modifier);
      }

      const option: CatalogModifierOption = {
        id: row.option_id,
        name: row.option_name,
        priceCents: Number(row.option_price_cents),
      };
      modifier.options.push(option);
    }

    const result = new Map<string, CatalogModifier[]>();
    for (const [productId, productMap] of grouped) {
      result.set(productId, Array.from(productMap.values()));
    }
    return result;
  }
}
