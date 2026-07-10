import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { productDisplayImage } from "../lib/brandImages.js";

const WishlistContext = createContext(null);
const STORAGE_KEY = "wishlist_v1";

export function WishlistProvider({ children }) {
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

  function toggle(product) {
    setItems((prev) => {
      const exists = prev.find((p) => p.slug === product.slug);
      if (exists) return prev.filter((p) => p.slug !== product.slug);
      return [
        ...prev,
        {
          slug: product.slug,
          name: product.name,
          price: product.price,
          oldPrice: product.oldPrice ?? null,
          image: productDisplayImage(product),
        },
      ];
    });
  }

  function remove(slug) {
    setItems((prev) => prev.filter((p) => p.slug !== slug));
  }

  function has(slug) {
    return items.some((p) => p.slug === slug);
  }

  function clear() {
    setItems([]);
  }

  const value = useMemo(
    () => ({ items, toggle, remove, has, clear, count: items.length }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside WishlistProvider");
  return ctx;
}
