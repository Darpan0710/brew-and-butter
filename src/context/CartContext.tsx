import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, MenuItem, SelectedCustomization } from '../types';

const CART_STORAGE_KEY = 'brew_and_butter_cart_v1';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addToCart: (item: MenuItem, quantity: number, selectedCustomizations: SelectedCustomization[]) => void;
  updateQuantity: (cartItemKey: string, delta: number) => void;
  removeItem: (cartItemKey: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function makeCartKey(menuItemId: string, selected: SelectedCustomization[]): string {
  const sortedIds = [...selected]
    .map((s) => `${s.groupId}:${s.optionId}`)
    .sort()
    .join('|');
  return `${menuItemId}__${sortedIds}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage failures
    }
  }, [items]);

  const addToCart = useCallback(
    (menuItem: MenuItem, quantity: number, selectedCustomizations: SelectedCustomization[]) => {
      const addonTotal = selectedCustomizations.reduce((sum, c) => sum + c.priceDelta, 0);
      const unitPrice = menuItem.price + addonTotal;
      const key = makeCartKey(menuItem.id, selectedCustomizations);

      setItems((prev) => {
        const existing = prev.find((i) => i.cartItemKey === key);
        if (existing) {
          return prev.map((i) =>
            i.cartItemKey === key ? { ...i, quantity: Math.min(25, i.quantity + quantity) } : i
          );
        }
        return [
          ...prev,
          {
            cartItemKey: key,
            menuItemId: menuItem.id,
            name: menuItem.name,
            image: menuItem.image,
            basePrice: menuItem.price,
            unitPrice,
            quantity: Math.max(1, Math.min(25, quantity)),
            selectedCustomizations,
          },
        ];
      });
    },
    []
  );

  const updateQuantity = useCallback((cartItemKey: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.cartItemKey === cartItemKey
            ? { ...item, quantity: Math.min(25, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((cartItemKey: string) => {
    setItems((prev) => prev.filter((item) => item.cartItemKey !== cartItemKey));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0), [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        drawerOpen,
        setDrawerOpen,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
