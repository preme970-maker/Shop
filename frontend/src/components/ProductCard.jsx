import { Eye, Heart, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { formatPrice } from "../lib/format.js";
import { useWishlist } from "../context/WishlistContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { productDisplayImage } from "../lib/brandImages.js";
import { totalStock } from "../lib/productUx.js";

export default function ProductCard({ product, onQuickView }) {
  const stock = totalStock(product);
  const outOfStock = !product.isAvailable || stock <= 0;
  const lowStock = stock > 0 && stock <= 3;
  const { has, toggle } = useWishlist();
  const { t } = useI18n();
  const liked = has(product.slug);
  const displayImage = productDisplayImage(product);

  return (
    <div className="group relative h-full">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggle(product);
        }}
        aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
        className={
          "absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/95 shadow-sm ring-1 ring-stone-900/10 transition hover:bg-white " +
          (liked ? "text-red-600" : "text-stone-500 hover:text-red-600")
        }
      >
        <Heart className={liked ? "h-5 w-5 fill-current" : "h-5 w-5"} />
      </button>

      <div className="card flex h-full flex-col overflow-hidden">
        <div className="relative">
          <Link to={`/products/${product.slug}`} className="block">
            <div className="relative aspect-[3/4] overflow-hidden bg-stone-100">
            {displayImage ? (
              <img
                src={displayImage}
                alt={product.name}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                loading="lazy"
                decoding="async"
                onError={(event) => {
                  event.currentTarget.src = productDisplayImage({ ...product, images: [] });
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center px-4 text-center text-sm font-medium text-stone-400">
                Image coming soon
              </div>
            )}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-stone-950/45 to-transparent opacity-0 transition group-hover:opacity-100" />
              <div className="absolute left-3 top-3 flex flex-col gap-1.5">
                {product.isNew ? <span className="badge bg-stone-950 text-white">New</span> : null}
                {product.oldPrice ? <span className="badge bg-orange-100 text-[#9f3e20]">Sale</span> : null}
                {outOfStock ? <span className="badge bg-stone-900 text-white">{t("common.out_of_stock")}</span> : null}
                {!outOfStock && lowStock ? (
                  <span className="badge badge-warning">{t("common.only_left", { count: stock })}</span>
                ) : null}
              </div>
            </div>
          </Link>
          {!outOfStock && onQuickView ? (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="absolute bottom-3 left-3 right-3 flex translate-y-0 items-center justify-center gap-2 rounded-lg bg-white/95 px-3 py-2 text-xs font-black text-stone-950 shadow-sm ring-1 ring-stone-900/10 transition hover:bg-[#fff2df] md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
            >
              <ShoppingBag className="h-4 w-4" />
              {t("shop.quick_view")}
            </button>
          ) : !outOfStock ? (
            <div className="absolute bottom-3 left-3 right-3 hidden translate-y-2 items-center justify-center gap-2 rounded-lg bg-white/95 px-3 py-2 text-xs font-bold text-stone-950 opacity-0 shadow-sm transition group-hover:translate-y-0 group-hover:opacity-100 md:flex">
              <Eye className="h-4 w-4" />
              {t("common.view_details")}
            </div>
          ) : null}
        </div>

        <Link to={`/products/${product.slug}`} className="flex flex-1 flex-col p-4">
            {product.category?.name ? (
              <div className="mb-1 line-clamp-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#c64c27]">
                {product.category.name}
              </div>
            ) : null}
            <div className="line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-5 text-stone-950">
              {product.name}
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <span className="text-base font-extrabold">{formatPrice(product.price)}</span>
              {product.oldPrice ? (
                <span className="text-xs text-stone-400 line-through">{formatPrice(product.oldPrice)}</span>
              ) : null}
            </div>
            <div className="mt-auto pt-3 text-xs font-semibold text-stone-500">
              {outOfStock ? t("common.out_of_stock") : t("common.in_stock")}
            </div>
        </Link>
      </div>
    </div>
  );
}
