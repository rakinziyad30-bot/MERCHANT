import { createContext, useCallback, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "../hooks/useAuth";
import {
  addToCart,
  clearCart,
  fetchCart,
  removeFromCart,
  updateCartQuantity,
} from "../services/cartApi";
import type { CartData } from "../types";

const EMPTY_CART: CartData = {
  storeGroups: [],
  totalItems: 0,
  storeCount: 0,
  grandSubtotal: 0,
  totalShipping: 0,
  grandTotal: 0,
  freeShippingThreshold: 150,
};

interface CartContextValue {
  cart: CartData;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addItem: (productId: number, quantity?: number) => Promise<CartData>;
  updateItem: (itemId: number, quantity: number) => Promise<CartData>;
  removeItem: (itemId: number) => Promise<CartData>;
  clearAll: () => Promise<CartData>;
}

export const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartData>(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user || user.role !== "CUSTOMER") {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchCart();
      setCart(data);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = useCallback(async (productId: number, quantity = 1) => {
    const data = await addToCart(productId, quantity);
    setCart(data);
    return data;
  }, []);

  const updateItem = useCallback(async (itemId: number, quantity: number) => {
    const data = await updateCartQuantity(itemId, quantity);
    setCart(data);
    return data;
  }, []);

  const removeItem = useCallback(async (itemId: number) => {
    const data = await removeFromCart(itemId);
    setCart(data);
    return data;
  }, []);

  const clearAll = useCallback(async () => {
    const data = await clearCart();
    setCart(data);
    return data;
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        refreshCart,
        addItem,
        updateItem,
        removeItem,
        clearAll,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
