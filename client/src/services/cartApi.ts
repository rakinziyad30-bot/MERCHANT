import { api } from "./api";
import type { CartData } from "../types";

export async function fetchCart(): Promise<CartData> {
  const { data } = await api.get<CartData>("/cart");
  return data;
}

export async function addToCart(productId: number, quantity = 1): Promise<CartData> {
  const { data } = await api.post<CartData>("/cart/items", { productId, quantity });
  return data;
}

export async function updateCartQuantity(itemId: number, quantity: number): Promise<CartData> {
  const { data } = await api.patch<CartData>(`/cart/items/${itemId}`, { quantity });
  return data;
}

export async function removeFromCart(itemId: number): Promise<CartData> {
  const { data } = await api.delete<CartData>(`/cart/items/${itemId}`);
  return data;
}

export async function clearCart(): Promise<CartData> {
  const { data } = await api.delete<CartData>("/cart");
  return data;
}
