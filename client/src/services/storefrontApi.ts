import { api } from "./api";
import type { Category, Product, Store } from "../types";

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await api.get<{ categories: Category[] }>("/categories");
  return data.categories;
}

export async function fetchPublicStores(params?: {
  search?: string;
  limit?: number;
}): Promise<Store[]> {
  const { data } = await api.get<{ stores: Store[] }>("/stores", { params });
  return data.stores;
}

export async function fetchPublicStore(slugOrId: string): Promise<Store> {
  const { data } = await api.get<{ store: Store }>(`/stores/${slugOrId}`);
  return data.store;
}

export async function fetchPublicProducts(params?: {
  search?: string;
  category?: string;
  store?: string;
  featured?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}): Promise<{
  items: Product[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const { data } = await api.get("/products", { params });
  return data;
}

export async function fetchPublicProduct(id: number): Promise<Product> {
  const { data } = await api.get<{ product: Product }>(`/products/${id}`);
  return data.product;
}
