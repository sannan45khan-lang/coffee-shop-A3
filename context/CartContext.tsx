"use client";

// The cart is needed on many pages (navbar badge, drink page, order page, checkout),
// so we keep it in one React Context and wrap the whole app with <CartProvider>.
// It is saved in localStorage so it survives a page refresh. Placed orders are
// saved in the database (see app/actions/orders.ts).

import { createContext, useContext, useEffect, useState } from "react";
import { CartItem } from "@/data/types";

const STORAGE_KEY = "brew-haven-cart";

interface CartContextValue {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  changeQuantity: (id: string, amount: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  totalCount: number;
  totalPrice: number;
}

const CartContext = createContext<CartContextValue | null>(null);

interface CartProviderProps {
  children: React.ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Load the saved cart once, after the first render in the browser.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only exists in the browser
      if (saved) setItems(JSON.parse(saved));
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    setLoaded(true);
  }, []);

  // Save the cart every time it changes.
  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, loaded]);

  function addItem(item: CartItem) {
    setItems((current) => [...current, item]);
  }

  // amount is +1 or -1. If the quantity reaches 0 the item is removed.
  function changeQuantity(id: string, amount: number) {
    setItems((current) =>
      current
        .map((item) => (item.id === id ? { ...item, quantity: Math.min(20, item.quantity + amount) } : item))
        .filter((item) => item.quantity > 0)
    );
  }

  function removeItem(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  function clearCart() {
    setItems([]);
  }

  // Derived values: calculated from items on every render.
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, changeQuantity, removeItem, clearCart, totalCount, totalPrice }}
    >
      {children}
    </CartContext.Provider>
  );
}

// Small helper hook so components can write: const { items } = useCart();
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside <CartProvider>");
  }
  return context;
}
