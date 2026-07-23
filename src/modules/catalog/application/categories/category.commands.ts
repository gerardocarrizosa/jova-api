export interface CreateCategoryCommand {
  name: string;
}

export interface UpdateCategoryCommand {
  id: string;
  name?: string;
  active?: boolean;
}
