export interface CreateProductCommand {
  name: string;
  description: string;
  categoryId: string;
  priceCents: number;
  modifierIds?: string[];
}

export interface UpdateProductCommand {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  priceCents: number;
  modifierIds?: string[];
}

export interface SearchProductsCommand {
  search?: string;
  categoryId?: string;
  active?: boolean;
  page: number;
  limit: number;
}

export interface RequestImageUploadCommand {
  productId: string;
  originalName: string;
  contentType: string;
}

export interface ConfirmImageUploadCommand {
  productId: string;
  path: string;
}

export interface UpdateProductModifiersCommand {
  productId: string;
  modifierIds: string[];
}
