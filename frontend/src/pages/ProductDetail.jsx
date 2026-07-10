import { useEffect, useMemo, useState } from "react";
import { Heart, Minus, PackageCheck, Plus, Ruler, Store, Truck, X, ZoomIn } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useCart } from "../context/CartContext.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { formatPrice, classNames } from "../lib/format.js";
import Reviews from "../components/Reviews.jsx";
import ProductCard from "../components/ProductCard.jsx";
import { useDocumentTitle, useMetaDescription } from "../lib/seo.js";
import { productDisplayImage } from "../lib/brandImages.js";
import {
  effectiveStock as getEffectiveStock,
  findVariant,
  firstAvailableSelection,
  galleryImages as getGalleryImages,
  readRecentlyViewed,
  recordRecentlyViewed,
} from "../lib/productUx.js";

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const { t } = useI18n();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [imageIdx, setImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [related, setRelated] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);

  useDocumentTitle(product ? product.name : t("product.loading"));
  useMetaDescription(product?.description || "");

  useEffect(() => {
    let cancelled = false;
    setProduct(null);
    setError(null);
    setImageIdx(0);
    api(`/products/${slug}`)
      .then((loaded) => {
        if (cancelled) return;
        const selection = firstAvailableSelection(loaded);
        setProduct(loaded);
        setSize(selection.size);
        setColor(selection.color);
        setQty(1);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Not found");
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    recordRecentlyViewed(product);
    setRecentlyViewed(readRecentlyViewed(product.slug));

    let cancelled = false;
    if (!product.category?.slug) {
      setRelated([]);
      return undefined;
    }
    api(`/products?category=${encodeURIComponent(product.category.slug)}&limit=8`)
      .then((res) => {
        if (!cancelled) {
          setRelated((res.items || []).filter((item) => item.slug !== product.slug).slice(0, 4));
        }
      })
      .catch(() => {
        if (!cancelled) setRelated([]);
      });
    return () => {
      cancelled = true;
    };
  }, [product]);

  const usesVariants = (product?.variants?.length || 0) > 0;

  const stockBySize = useMemo(() => {
    if (!usesVariants) return null;
    const map = new Map();
    for (const variant of product.variants) {
      map.set(variant.size || "", (map.get(variant.size || "") || 0) + (variant.stock || 0));
    }
    return map;
  }, [product, usesVariants]);

  const stockByColor = useMemo(() => {
    if (!usesVariants) return null;
    const map = new Map();
    for (const variant of product.variants) {
      if (size && (variant.size || "") !== size) continue;
      map.set(variant.color || "", (map.get(variant.color || "") || 0) + (variant.stock || 0));
    }
    return map;
  }, [product, usesVariants, size]);

  if (error) {
    return <div className="min-h-screen bg-[#f7f7f4] py-16 text-center text-stone-600">{error}</div>;
  }

  if (!product) {
    return <div className="min-h-screen bg-[#f7f7f4] py-16 text-center text-stone-600">{t("product.loading")}</div>;
  }

  const selectedVariant = usesVariants ? findVariant(product.variants, size, color) : null;
  const effectiveStock = usesVariants ? selectedVariant?.stock || 0 : getEffectiveStock(product, size, color);
  const outOfStock = !product.isAvailable || effectiveStock <= 0 || (usesVariants && !selectedVariant);
  const liked = has(product.slug);
  const galleryImages = getGalleryImages(product);

  function handleAdd() {
    if (outOfStock) return;
    addItem({
      productId: product._id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: galleryImages[0] || productDisplayImage(product),
      size,
      color,
      qty,
      maxStock: effectiveStock,
    });
    navigate("/cart");
  }

  return (
    <div className="min-h-screen bg-[#f7f7f4] py-8">
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
          <div className="space-y-4">
            <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-stone-100">
              {galleryImages[imageIdx] ? (
                <img
                  src={galleryImages[imageIdx]}
                  alt={product.name}
                  className="h-full w-full object-cover"
                  fetchPriority="high"
                  decoding="async"
                  onError={(event) => {
                    event.currentTarget.src = productDisplayImage({ ...product, images: [] });
                  }}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm font-medium text-stone-400">
                  Image coming soon
                </div>
              )}
              {galleryImages[imageIdx] ? (
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-lg bg-white/95 px-4 py-2 text-xs font-black text-stone-950 shadow-sm ring-1 ring-stone-900/10"
                >
                  <ZoomIn className="h-4 w-4" />
                  {t("product.zoom_image")}
                </button>
              ) : null}
            </div>
            {galleryImages.length > 1 ? (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {galleryImages.map((src, index) => (
                  <button
                    key={`${src}-${index}`}
                    type="button"
                    onClick={() => setImageIdx(index)}
                    className={classNames(
                      "h-20 w-20 shrink-0 overflow-hidden rounded-lg border bg-stone-100",
                      imageIdx === index ? "border-stone-950" : "border-stone-200",
                    )}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="space-y-6">
            <div>
              {product.category ? (
                <div className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#c64c27]">{product.category.name}</div>
              ) : null}
              <h1 className="text-3xl font-bold leading-tight text-stone-950 md:text-4xl">{product.name}</h1>
              {product.description ? <p className="mt-4 leading-7 text-stone-600">{product.description}</p> : null}
            </div>

            <div>
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-bold text-stone-950">{formatPrice(product.price)}</span>
                {product.oldPrice ? (
                  <span className="text-lg text-stone-400 line-through">{formatPrice(product.oldPrice)}</span>
                ) : null}
              </div>
              <div className="mt-3">
                {outOfStock ? (
                  <span className="badge badge-error">{t("common.out_of_stock")}</span>
                ) : effectiveStock <= 3 ? (
                  <span className="badge badge-warning">{t("common.only_left", { count: effectiveStock })}</span>
                ) : (
                  <span className="badge badge-success">{t("common.in_stock")}</span>
                )}
              </div>
            </div>

            {product.sizes?.length > 0 ? (
              <div className="card-elevated space-y-3 p-4">
                <label className="label">{t("product.select_size")}</label>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((itemSize) => {
                    const disabled = usesVariants && (stockBySize?.get(itemSize) || 0) <= 0;
                    return (
                      <button
                        key={itemSize}
                        type="button"
                        onClick={() => {
                          if (disabled) return;
                          setSize(itemSize);
                          const availableColor = product.variants?.find(
                            (variant) => variant.size === itemSize && (variant.stock || 0) > 0,
                          )?.color;
                          if (availableColor) setColor(availableColor);
                          setQty(1);
                        }}
                        disabled={disabled}
                        className={classNames(
                          "rounded-lg px-4 py-2 text-sm font-bold",
                          disabled
                            ? "bg-stone-100 text-stone-400"
                            : size === itemSize
                              ? "bg-stone-950 text-white"
                              : "border border-stone-300 bg-white text-stone-700 hover:border-stone-950",
                        )}
                      >
                        {itemSize}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {product.colors?.length > 0 ? (
              <div className="card-elevated space-y-3 p-4">
                <label className="label">{t("product.select_color")}</label>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((itemColor) => {
                    const disabled = usesVariants && (stockByColor?.get(itemColor) || 0) <= 0;
                    return (
                      <button
                        key={itemColor}
                        type="button"
                        onClick={() => {
                          if (disabled) return;
                          setColor(itemColor);
                          setQty(1);
                        }}
                        disabled={disabled}
                        className={classNames(
                          "rounded-lg px-4 py-2 text-sm font-bold",
                          disabled
                            ? "bg-stone-100 text-stone-400"
                            : color === itemColor
                              ? "bg-stone-950 text-white"
                              : "border border-stone-300 bg-white text-stone-700 hover:border-stone-950",
                        )}
                      >
                        {itemColor}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="card-elevated space-y-4 p-4">
              <div className="flex items-center gap-4">
                <span className="font-bold text-stone-700">{t("product.quantity")}</span>
                <div className="inline-flex items-center rounded-lg border border-stone-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((value) => Math.max(1, value - 1))}
                    className="grid h-9 w-9 place-items-center hover:bg-stone-100"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-9 text-center font-bold">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((value) => Math.min(effectiveStock || value + 1, value + 1))}
                    disabled={outOfStock || qty >= effectiveStock}
                    className="grid h-9 w-9 place-items-center hover:bg-stone-100"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-[1fr_52px] gap-3">
                <button type="button" disabled={outOfStock} className="btn-primary py-3" onClick={handleAdd}>
                  {outOfStock ? t("common.out_of_stock") : t("common.add_to_cart")}
                </button>
                <button
                  type="button"
                  onClick={() => toggle(product)}
                  className={classNames(
                    "grid rounded-lg place-items-center",
                    liked ? "bg-rose-100 text-rose-700" : "bg-stone-100 text-stone-500 hover:text-rose-700",
                  )}
                  aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
                >
                  <Heart className={liked ? "h-6 w-6 fill-current" : "h-6 w-6"} />
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="card-elevated p-4">
                <h3 className="mb-3 flex items-center gap-2 font-bold text-stone-950">
                  <Truck className="h-5 w-5 text-[#c64c27]" />
                  {t("product.delivery_info")}
                </h3>
                <div className="space-y-2 text-sm text-stone-700">
                  <div className="flex gap-2"><PackageCheck className="h-4 w-4" /> {t("product.cash")}</div>
                  <div className="flex gap-2"><Truck className="h-4 w-4" /> {t("product.local_delivery")}</div>
                  <div className="flex gap-2"><Store className="h-4 w-4" /> {t("product.pickup")}</div>
                </div>
              </div>
              <div className="card-elevated p-4">
                <h3 className="mb-3 flex items-center gap-2 font-bold text-stone-950">
                  <Ruler className="h-5 w-5 text-[#c64c27]" />
                  {t("product.size_guide")}
                </h3>
                <p className="text-sm leading-6 text-stone-700">{t("product.size_guide_text")}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-16">
        <Reviews slug={product.slug} />
      </div>

      {related.length ? (
        <section className="mx-auto mt-12 max-w-7xl px-4">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-3xl font-black text-[#2f201b]">{t("product.related_title")}</h2>
              <p className="mt-1 text-sm font-semibold text-stone-600">More local finds from the same category.</p>
            </div>
            <Link to={`/products?category=${product.category.slug}`} className="hidden text-sm font-black text-[#c64c27] sm:inline">
              {t("common.view_all")}
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      ) : null}

      {recentlyViewed.length ? (
        <section className="mx-auto mt-12 max-w-7xl px-4">
          <h2 className="mb-5 font-serif text-3xl font-black text-[#2f201b]">{t("product.recent_title")}</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {recentlyViewed.slice(0, 4).map((item) => (
              <Link key={item.slug} to={`/products/${item.slug}`} className="card overflow-hidden">
                <div className="aspect-[3/4] bg-stone-100">
                  {item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" loading="lazy" decoding="async" /> : null}
                </div>
                <div className="p-3">
                  {item.categoryName ? (
                    <div className="mb-1 line-clamp-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#c64c27]">
                      {item.categoryName}
                    </div>
                  ) : null}
                  <h3 className="line-clamp-2 text-sm font-black text-stone-950">{item.name}</h3>
                  <p className="mt-2 font-black">{formatPrice(item.price)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <div className="fixed bottom-16 left-0 right-0 z-30 flex gap-3 border-t border-stone-200 bg-white p-3 md:hidden">
        <div className="flex-1">
          <div className="font-bold text-stone-950">{formatPrice(product.price)}</div>
          {product.oldPrice ? <div className="text-xs text-stone-400 line-through">{formatPrice(product.oldPrice)}</div> : null}
        </div>
        <button type="button" disabled={outOfStock} className="btn-primary flex-1 py-2 text-sm" onClick={handleAdd}>
          {outOfStock ? t("common.out_of_stock") : t("common.add_to_cart")}
        </button>
      </div>

      {zoomOpen ? (
        <div className="fixed inset-0 z-50 bg-stone-950/90 p-4">
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-lg bg-white text-stone-950"
            aria-label="Close image"
          >
            <X className="h-6 w-6" />
          </button>
          <div className="flex h-full items-center justify-center">
            <img src={galleryImages[imageIdx]} alt={product.name} className="max-h-full max-w-full rounded-lg object-contain" />
          </div>
        </div>
      ) : null}
    </div>
  );
}
