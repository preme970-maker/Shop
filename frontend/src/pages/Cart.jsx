import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { formatPrice } from "../lib/format.js";
import CheckoutProgress from "../components/CheckoutProgress.jsx";

export default function Cart() {
  const { items, updateQty, removeItem, subtotal, lineKey } = useCart();
  const { t } = useI18n();

  if (items.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4 py-16">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-lg bg-stone-200">
            <ShoppingBag className="h-8 w-8 text-stone-700" />
          </div>
          <h1 className="text-3xl font-bold text-stone-950">{t("cart.empty_title")}</h1>
          <p className="mt-3 text-stone-600">{t("cart.empty_text")}</p>
          <Link to="/products" className="btn-primary mt-8">
            {t("home.shop_now")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 pb-32 pt-8 md:pb-8">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-stone-950">{t("cart.title")}</h1>
          <p className="mt-2 text-sm font-medium text-stone-600">
            {items.length} {t("common.items")}
          </p>
        </div>

        <div className="mb-6">
          <CheckoutProgress current="cart" />
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-3">
            {items.map((item) => {
              const key = lineKey(item);
              return (
                <div key={key} className="card-elevated flex gap-4 p-4">
                  <div className="h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    ) : null}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <Link to={`/products/${item.slug}`} className="line-clamp-2 font-bold text-stone-950 hover:text-stone-700">
                        {item.name}
                      </Link>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        {item.size ? <span className="badge">{item.size}</span> : null}
                        {item.color ? <span className="badge">{item.color}</span> : null}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div className="inline-flex items-center rounded-lg border border-stone-300 bg-white">
                        <button
                          type="button"
                          className="grid h-9 w-9 place-items-center text-stone-700 hover:bg-stone-100"
                          onClick={() => updateQty(key, item.qty - 1)}
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-9 text-center text-sm font-bold">{item.qty}</span>
                        <button
                          type="button"
                          className="grid h-9 w-9 place-items-center text-stone-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                          onClick={() => updateQty(key, item.qty + 1)}
                          disabled={item.maxStock > 0 && item.qty >= item.maxStock}
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="text-lg font-bold text-stone-950">{formatPrice(item.price * item.qty)}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="self-start rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-700"
                    onClick={() => removeItem(key)}
                    aria-label={t("common.remove")}
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              );
            })}
          </div>

          <aside className="lg:sticky lg:top-24 lg:h-fit">
            <div className="card-elevated space-y-5 p-6">
              <h2 className="text-lg font-bold text-stone-950">{t("cart.summary")}</h2>
              <div className="space-y-3 border-b border-stone-200 pb-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-stone-600">{t("common.subtotal")}</span>
                  <span className="font-bold">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-600">{t("common.shipping")}</span>
                  <span className="font-medium text-amber-700">{t("cart.calculated_checkout")}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold">{t("common.total")}</span>
                <span className="text-2xl font-bold">{formatPrice(subtotal)}</span>
              </div>
              <p className="rounded-lg bg-[#fff2df] p-3 text-center text-xs font-bold leading-5 text-[#6f5447]">
                {t("cart.community_note")}
              </p>
              <Link to="/checkout" className="btn-primary w-full">
                {t("cart.proceed")}
              </Link>
              <Link to="/products" className="btn-outline w-full">
                {t("common.continue_shopping")}
              </Link>
            </div>
          </aside>
        </div>
      </div>

      <div className="fixed bottom-16 left-0 right-0 z-30 border-t border-[#ead8c6] bg-white p-3 shadow-[0_-8px_24px_rgba(28,25,23,0.10)] md:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold uppercase tracking-[0.12em] text-stone-500">{t("common.subtotal")}</div>
            <div className="text-lg font-black text-stone-950">{formatPrice(subtotal)}</div>
          </div>
          <Link to="/checkout" className="btn-primary shrink-0 px-5 py-3">
            {t("cart.proceed")}
          </Link>
        </div>
      </div>
    </div>
  );
}
