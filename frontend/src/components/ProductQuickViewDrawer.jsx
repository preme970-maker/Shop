import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ExternalLink, Heart, Minus, Plus, ShoppingBag, Store, Truck, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { classNames, formatPrice } from "../lib/format.js";
import {
  effectiveStock,
  firstAvailableSelection,
  galleryImages,
  isSelectionOutOfStock,
  stockByColor,
  stockBySize,
} from "../lib/productUx.js";

export default function ProductQuickViewDrawer({ product, onClose }) {
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const { t } = useI18n();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!product) return;
    const selection = firstAvailableSelection(product);
    setSize(selection.size);
    setColor(selection.color);
    setQty(1);
    setAdded(false);
  }, [product]);

  useEffect(() => {
    if (!product) return undefined;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [product]);

  const sizeStock = useMemo(() => stockBySize(product), [product]);
  const colorStock = useMemo(() => stockByColor(product, size), [product, size]);

  if (!product) return null;

  const images = galleryImages(product);
  const stock = effectiveStock(product, size, color);
  const outOfStock = isSelectionOutOfStock(product, size, color);
  const liked = has(product.slug);

  function addToCart() {
    if (outOfStock) return;
    addItem({
      productId: product._id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: images[0] || "",
      size,
      color,
      qty,
      maxStock: stock,
    });
    setAdded(true);
  }

  return (
    <div className="fixed inset-0 z-50">
      <button type="button" className="absolute inset-0 bg-stone-950/45" onClick={onClose} aria-label="Close quick view" />
      <aside className="absolute bottom-0 right-0 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-[#fffaf2] shadow-2xl md:bottom-auto md:top-0 md:h-full md:max-h-none md:w-[440px] md:rounded-l-2xl md:rounded-tr-none">
        <div className="flex items-center justify-between border-b border-[#ead8c6] px-5 py-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-[#c64c27]">{t("shop.quick_add")}</p>
            <h2 className="line-clamp-1 text-lg font-black text-[#2f201b]">{product.name}</h2>
          </div>
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-lg border border-[#ead8c6] bg-white" aria-label="Close quick view">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-[118px_1fr] gap-4">
            <img src={images[0]} alt={product.name} className="aspect-[3/4] rounded-lg object-cover" />
            <div>
              {product.category?.name ? (
                <p className="text-xs font-black uppercase tracking-[0.14em] text-[#c64c27]">{product.category.name}</p>
              ) : null}
              <div className="mt-2 flex flex-wrap items-baseline gap-2">
                <span className="text-2xl font-black">{formatPrice(product.price)}</span>
                {product.oldPrice ? <span className="text-sm text-stone-400 line-through">{formatPrice(product.oldPrice)}</span> : null}
              </div>
              <p className="mt-2 text-sm font-semibold text-stone-600">
                {outOfStock ? t("common.out_of_stock") : stock <= 3 ? t("common.only_left", { count: stock }) : t("common.in_stock")}
              </p>
              <div className="mt-4 flex gap-2 text-xs font-bold text-stone-600">
                <span className="inline-flex items-center gap-1"><Truck className="h-4 w-4 text-[#c64c27]" /> Local delivery</span>
                <span className="inline-flex items-center gap-1"><Store className="h-4 w-4 text-[#c64c27]" /> Pickup</span>
              </div>
            </div>
          </div>

          {product.sizes?.length ? (
            <section className="mt-5">
              <label className="label">{t("product.select_size")}</label>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((itemSize) => {
                  const disabled = product.variants?.length && (sizeStock?.get(itemSize) || 0) <= 0;
                  return (
                    <button
                      key={itemSize}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        setSize(itemSize);
                        const availableColor = product.variants?.find(
                          (variant) => variant.size === itemSize && (variant.stock || 0) > 0,
                        )?.color;
                        if (availableColor) setColor(availableColor);
                        setQty(1);
                        setAdded(false);
                      }}
                      className={classNames(
                        "rounded-lg px-4 py-2 text-sm font-black",
                        disabled
                          ? "bg-stone-100 text-stone-400"
                          : size === itemSize
                            ? "bg-stone-950 text-white"
                            : "border border-stone-300 bg-white text-stone-700",
                      )}
                    >
                      {itemSize}
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {product.colors?.length ? (
            <section className="mt-5">
              <label className="label">{t("product.select_color")}</label>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((itemColor) => {
                  const disabled = product.variants?.length && (colorStock?.get(itemColor) || 0) <= 0;
                  return (
                    <button
                      key={itemColor}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        setColor(itemColor);
                        setQty(1);
                        setAdded(false);
                      }}
                      className={classNames(
                        "rounded-lg px-4 py-2 text-sm font-black",
                        disabled
                          ? "bg-stone-100 text-stone-400"
                          : color === itemColor
                            ? "bg-stone-950 text-white"
                            : "border border-stone-300 bg-white text-stone-700",
                      )}
                    >
                      {itemColor}
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          <section className="mt-5 flex items-center justify-between rounded-lg border border-[#ead8c6] bg-white p-3">
            <span className="font-black text-[#2f201b]">{t("product.quantity")}</span>
            <div className="inline-flex items-center rounded-lg border border-stone-300">
              <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))} className="grid h-9 w-9 place-items-center" aria-label="Decrease quantity">
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-9 text-center font-black">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((value) => Math.min(stock || value + 1, value + 1))}
                disabled={outOfStock || qty >= stock}
                className="grid h-9 w-9 place-items-center disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </section>

          {added ? (
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm font-bold text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              Added to cart.
            </div>
          ) : null}
        </div>

        <div className="grid gap-2 border-t border-[#ead8c6] bg-white p-4">
          <button type="button" disabled={outOfStock} onClick={addToCart} className="btn-primary w-full py-3">
            <ShoppingBag className="h-5 w-5" />
            {outOfStock ? t("common.out_of_stock") : t("common.add_to_cart")}
          </button>
          <div className="grid grid-cols-[52px_1fr] gap-2">
            <button
              type="button"
              onClick={() => toggle(product)}
              className={classNames("grid h-12 place-items-center rounded-lg", liked ? "bg-rose-100 text-rose-700" : "bg-stone-100 text-stone-600")}
              aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
            >
              <Heart className={liked ? "h-5 w-5 fill-current" : "h-5 w-5"} />
            </button>
            <Link to={`/products/${product.slug}`} onClick={onClose} className="btn-outline w-full">
              <ExternalLink className="h-4 w-4" />
              {t("product.view_full")}
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
