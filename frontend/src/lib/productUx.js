import { productDisplayImage } from "./brandImages.js";

export const RECENTLY_VIEWED_KEY = "recently_viewed_v1";

export function findVariant(variants, size, color) {
  if (!variants?.length) return null;
  const selectedSize = (size || "").trim().toLowerCase();
  const selectedColor = (color || "").trim().toLowerCase();
  return (
    variants.find(
      (variant) =>
        (variant.size || "").trim().toLowerCase() === selectedSize &&
        (variant.color || "").trim().toLowerCase() === selectedColor,
    ) || null
  );
}

export function firstAvailableSelection(product) {
  const variant = product?.variants?.find((item) => (item.stock || 0) > 0) || product?.variants?.[0];
  return {
    size: variant?.size || product?.sizes?.[0] || "",
    color: variant?.color || product?.colors?.[0] || "",
  };
}

export function totalStock(product) {
  if (product?.variants?.length) {
    return product.variants.reduce((sum, variant) => sum + (variant.stock || 0), 0);
  }
  return product?.stock || 0;
}

export function stockBySize(product) {
  if (!product?.variants?.length) return null;
  const map = new Map();
  for (const variant of product.variants) {
    map.set(variant.size || "", (map.get(variant.size || "") || 0) + (variant.stock || 0));
  }
  return map;
}

export function stockByColor(product, size) {
  if (!product?.variants?.length) return null;
  const map = new Map();
  for (const variant of product.variants) {
    if (size && (variant.size || "") !== size) continue;
    map.set(variant.color || "", (map.get(variant.color || "") || 0) + (variant.stock || 0));
  }
  return map;
}

export function effectiveStock(product, size, color) {
  if (product?.variants?.length) {
    return findVariant(product.variants, size, color)?.stock || 0;
  }
  return product?.stock || 0;
}

export function isSelectionOutOfStock(product, size, color) {
  if (!product?.isAvailable) return true;
  if (product?.variants?.length && !findVariant(product.variants, size, color)) return true;
  return effectiveStock(product, size, color) <= 0;
}

export function galleryImages(product) {
  const realImages = product?.images?.filter((src) => src && !/placehold\.co|placeholder/i.test(src)) || [];
  return realImages.length ? realImages : [productDisplayImage(product)].filter(Boolean);
}

export function compactProduct(product) {
  return {
    slug: product.slug,
    name: product.name,
    price: product.price,
    oldPrice: product.oldPrice ?? null,
    image: productDisplayImage(product),
    categoryName: product.category?.name || "",
  };
}

export function readRecentlyViewed(excludeSlug = "") {
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item?.slug && item.slug !== excludeSlug).slice(0, 8) : [];
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(product) {
  if (!product?.slug) return [];
  const nextItem = compactProduct(product);
  const next = [nextItem, ...readRecentlyViewed(product.slug)].slice(0, 8);
  try {
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
  } catch {
    /* ignore storage failures */
  }
  return next;
}
