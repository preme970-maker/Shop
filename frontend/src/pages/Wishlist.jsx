import { Heart, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { formatPrice } from "../lib/format.js";

export default function Wishlist() {
  const { items, remove, clear } = useWishlist();
  const { t } = useI18n();

  if (items.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4 py-16">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-lg bg-rose-100 text-rose-700">
            <Heart className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold text-stone-950">{t("wishlist.empty")}</h1>
          <p className="mt-3 text-stone-600">{t("wishlist.empty_text")}</p>
          <Link to="/products" className="btn-primary mt-8">
            {t("home.shop_now")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 py-8">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-stone-950">{t("wishlist.title")}</h1>
            <p className="mt-2 text-sm font-medium text-stone-600">
              {items.length} {t("common.items")}
            </p>
          </div>
          <button type="button" className="btn-outline px-4" onClick={clear}>
            <Trash2 className="h-4 w-4" />
            {t("wishlist.clear")}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {items.map((product) => (
            <div key={product.slug} className="group relative">
              <button
                type="button"
                className="absolute right-2 top-2 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-red-600 shadow-sm hover:bg-white"
                onClick={() => remove(product.slug)}
                aria-label={t("common.remove")}
              >
                <Trash2 className="h-4 w-4" />
              </button>

              <Link to={`/products/${product.slug}`} className="block">
                <div className="card overflow-hidden">
                  <div className="aspect-[3/4] bg-stone-100">
                    {product.image ? (
                      <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div className="p-3">
                    <h3 className="line-clamp-2 text-sm font-bold text-stone-950">{product.name}</h3>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-sm font-bold">{formatPrice(product.price)}</span>
                      {product.oldPrice ? (
                        <span className="text-xs text-stone-400 line-through">{formatPrice(product.oldPrice)}</span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
