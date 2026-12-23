import { createContext, useContext, useMemo, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "dine-n-me-cart";

function readStoredCart() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(stored)) {
      return [];
    }
    return stored.filter(
      (item) => typeof item.id === "string" && Number.isInteger(item.quantity) &&
        item.quantity > 0 && item.quantity <= 20
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart);

  const updateItems = (updater) => {
    setItems((current) => {
      const next = updater(current);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const value = useMemo(() => ({
    items,
    addItem(id, quantity = 1) {
      updateItems((current) => {
        const existing = current.find((item) => item.id === id);
        if (existing) {
          return current.map((item) => item.id === id
            ? { ...item, quantity: Math.min(20, item.quantity + quantity) }
            : item);
        }
        return [...current, { id, quantity: Math.min(20, quantity) }];
      });
    },
    updateQuantity(id, quantity) {
      updateItems((current) => quantity <= 0
        ? current.filter((item) => item.id !== id)
        : current.map((item) => item.id === id
          ? { ...item, quantity: Math.min(20, quantity) }
          : item));
    },
    removeItem(id) {
      updateItems((current) => current.filter((item) => item.id !== id));
    },
    clearCart() {
      updateItems(() => []);
    },
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0)
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return context;
}
