import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "cart_v1";

function lineKey(item) {
  return `${item.productId}|${item.size || ""}|${item.color || ""}`;
}

function clampQty(qty, maxStock) {
  const requested = Math.max(1, Number(qty) || 1);
  const max = Number(maxStock || 0);
  return max > 0 ? Math.min(requested, max) : requested;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  function addItem(item) {
    setItems((prev) => {
      const key = lineKey(item);
      const existing = prev.find((i) => lineKey(i) === key);
      if (existing) {
        return prev.map((i) =>
          lineKey(i) === key
            ? { ...i, maxStock: item.maxStock || i.maxStock, qty: clampQty(i.qty + (item.qty || 1), item.maxStock || i.maxStock) }
            : i,
        );
      }
      return [...prev, { ...item, qty: clampQty(item.qty || 1, item.maxStock) }];
    });
  }

  function updateQty(key, qty) {
    setItems((prev) =>
      prev
        .map((i) => (lineKey(i) === key ? { ...i, qty: clampQty(qty, i.maxStock) } : i))
        .filter((i) => i.qty > 0),
    );
  }

  function removeItem(key) {
    setItems((prev) => prev.filter((i) => lineKey(i) !== key));
  }

  function clear() {
    setItems([]);
  }

  const totalQty = items.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = items.reduce((sum, i) => sum + i.qty * i.price, 0);

  const value = useMemo(
    () => ({ items, addItem, updateQty, removeItem, clear, totalQty, subtotal, lineKey }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
