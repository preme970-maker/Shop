import { useEffect, useMemo, useState } from "react";
import { Filter, MapPin, Search, ShieldCheck, SlidersHorizontal, Truck, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useI18n } from "../context/I18nContext.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import ProductCard from "../components/ProductCard.jsx";
import ProductQuickViewDrawer from "../components/ProductQuickViewDrawer.jsx";

const SORT_KEYS = {
  newest: "shop.sort_newest",
  oldest: "shop.sort_oldest",
  price_asc: "shop.sort_price_asc",
  price_desc: "shop.sort_price_desc",
  popular: "shop.sort_popular",
};

export default function Products() {
  const { t } = useI18n();
  const { settings } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [quickProduct, setQuickProduct] = useState(null);

  const params = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);

  useEffect(() => {
    api("/categories").then((c) => setCategories(c.filter((x) => x.isActive))).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const qs = new URLSearchParams(params).toString();
    api(`/products?${qs}`)
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "We could not load products.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params]);

  function update(name, value) {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(name);
    else next.set(name, value);
    next.delete("page");
    setSearchParams(next);
  }

  function clearFilters(names) {
    const next = new URLSearchParams(searchParams);
    names.forEach((name) => next.delete(name));
    next.delete("page");
    setSearchParams(next);
  }

  function resetFilters() {
    setSearchParams(new URLSearchParams());
    setFiltersOpen(false);
  }

  const activeFilters = useMemo(() => {
    const category = categories.find((item) => item.slug === params.category);
    const filters = [];
    if (params.q) filters.push({ key: "q", label: `${t("common.search")}: ${params.q}`, clear: ["q"] });
    if (params.category) filters.push({ key: "category", label: category?.name || params.category, clear: ["category"] });
    if (params.minPrice || params.maxPrice) {
      filters.push({
        key: "price",
        label: `Price: ${params.minPrice || "0"} - ${params.maxPrice || "max"}`,
        clear: ["minPrice", "maxPrice"],
      });
    }
    if (params.size) filters.push({ key: "size", label: `${t("shop.size")}: ${params.size}`, clear: ["size"] });
    if (params.color) filters.push({ key: "color", label: `${t("shop.color")}: ${params.color}`, clear: ["color"] });
    if (params.available === "true") filters.push({ key: "available", label: t("shop.available_only"), clear: ["available"] });
    if (params.sort && params.sort !== "newest") {
      filters.push({ key: "sort", label: t(SORT_KEYS[params.sort] || "shop.sort_newest"), clear: ["sort"] });
    }
    return filters;
  }, [categories, params, t]);

  return (
    <div className="min-h-screen bg-[#f7f7f4] py-6 md:py-8">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-5 rounded-lg border border-[#ead8c6] bg-[#fffaf2] p-5 shadow-sm md:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="text-xs font-black uppercase tracking-[0.14em] text-[#c64c27]">{t("shop.market_badge")}</span>
              <h1 className="mt-2 max-w-2xl text-3xl font-black leading-tight text-stone-950 md:text-4xl">
                {t("shop.market_title")}
              </h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold text-stone-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#c64c27]" />
                  {settings?.marketLocation || "Serving local communities near you"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-[#c64c27]" />
                  {t("shop.market_trust")}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="rounded-lg bg-white px-4 py-2 text-sm font-black text-stone-700 ring-1 ring-[#ead8c6]">
                {loading ? t("common.loading") : t("shop.count", { shown: data.items.length, total: data.total })}
              </p>
              <button type="button" onClick={resetFilters} className="btn-outline px-4 py-2">
                {t("common.reset")}
              </button>
            </div>
          </div>
        </div>

        <div className="mb-5 flex flex-col gap-3 lg:hidden">
          <button type="button" onClick={() => setFiltersOpen(true)} className="btn-secondary w-full">
            <Filter className="h-4 w-4" />
            {t("shop.filters")}
          </button>
        </div>

        {activeFilters.length ? (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="text-xs font-black uppercase tracking-[0.14em] text-stone-500">{t("shop.active_filters")}</span>
            {activeFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={() => clearFilters(filter.clear)}
                className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#ead8c6] bg-white px-3 py-1.5 text-xs font-black text-stone-700 shadow-sm hover:border-[#c64c27] hover:text-[#c64c27]"
              >
                <span className="truncate">{filter.label}</span>
                <X className="h-3.5 w-3.5 shrink-0" />
              </button>
            ))}
          </div>
        ) : null}

        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside className="hidden space-y-5 lg:sticky lg:top-24 lg:block lg:h-fit">
            <FiltersPanel
              t={t}
              params={params}
              categories={categories}
              update={update}
              reset={resetFilters}
            />
          </aside>

          <section>
            {loading ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div key={index} className="aspect-[3/4] animate-pulse rounded-lg bg-stone-200" />
                ))}
              </div>
            ) : error ? (
              <div className="card-elevated border border-red-200 bg-red-50 p-10 text-center">
                <h3 className="text-xl font-black text-red-900">Unable to load products</h3>
                <p className="mx-auto mt-2 max-w-md text-sm font-semibold text-red-800">{error}</p>
                <button type="button" className="btn-primary mt-5" onClick={() => window.location.reload()}>
                  Try again
                </button>
              </div>
            ) : data.items.length === 0 ? (
              <div className="card-elevated p-10 text-center">
                <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-lg bg-[#fff2df] text-[#c64c27]">
                  <ShieldCheck className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-black text-stone-950">{t("shop.no_results")}</h3>
                <p className="mx-auto mt-2 max-w-md text-sm font-semibold text-stone-600">{t("shop.adjust_filters")}</p>
                <button type="button" className="btn-primary mt-5" onClick={resetFilters}>
                  {t("common.clear")}
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
                  {data.items.map((product) => (
                    <ProductCard key={product._id} product={product} onQuickView={setQuickProduct} />
                  ))}
                </div>

                {data.pages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2 border-t border-stone-200 pt-8">
                    {Array.from({ length: data.pages }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        className={
                          data.page === i + 1
                            ? "h-9 w-9 rounded-lg bg-stone-950 text-sm font-bold text-white"
                            : "h-9 w-9 rounded-lg border border-stone-300 bg-white text-sm font-bold text-stone-700 hover:border-stone-950"
                        }
                        onClick={() => update("page", String(i + 1))}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {filtersOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" className="absolute inset-0 bg-stone-950/40" onClick={() => setFiltersOpen(false)} aria-label={t("shop.close_filters")} />
          <aside className="absolute inset-x-0 bottom-0 max-h-[86vh] overflow-y-auto rounded-t-2xl bg-[#fffaf2] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-black text-stone-950">{t("shop.filters")}</h2>
              <button type="button" onClick={() => setFiltersOpen(false)} className="grid h-10 w-10 place-items-center rounded-lg border border-[#ead8c6] bg-white" aria-label={t("shop.close_filters")}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <FiltersPanel
              t={t}
              params={params}
              categories={categories}
              update={update}
              reset={resetFilters}
              onClose={() => setFiltersOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      <ProductQuickViewDrawer product={quickProduct} onClose={() => setQuickProduct(null)} />
    </div>
  );
}

function FiltersPanel({ t, params, categories, update, reset, onClose }) {
  return (
    <div className="surface space-y-5 p-5">
      <div className="flex items-center gap-2 font-bold text-stone-950">
        <SlidersHorizontal className="h-5 w-5 text-[#c64c27]" />
        {t("shop.filters")}
      </div>

      <div>
        <label className="label">{t("common.search")}</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-stone-400" />
          <input
            key={params.q || "empty"}
            className="input pl-10"
            placeholder={t("shop.search_placeholder")}
            defaultValue={params.q || ""}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                update("q", e.currentTarget.value);
                onClose?.();
              }
            }}
          />
        </div>
      </div>

      <div>
        <label className="label">{t("shop.category")}</label>
        <select className="input" value={params.category || ""} onChange={(e) => update("category", e.target.value)}>
          <option value="">{t("shop.all_categories")}</option>
          {categories.map((category) => (
            <option key={category._id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label">{t("shop.price_range")}</label>
        <div className="grid grid-cols-2 gap-3">
          <input type="number" className="input" placeholder={t("shop.min")} value={params.minPrice || ""} onChange={(e) => update("minPrice", e.target.value)} />
          <input type="number" className="input" placeholder={t("shop.max")} value={params.maxPrice || ""} onChange={(e) => update("maxPrice", e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">{t("shop.size")}</label>
          <input className="input" placeholder="M, L, XL" value={params.size || ""} onChange={(e) => update("size", e.target.value)} />
        </div>
        <div>
          <label className="label">{t("shop.color")}</label>
          <input className="input" placeholder="Noir" value={params.color || ""} onChange={(e) => update("color", e.target.value)} />
        </div>
      </div>

      <div>
        <label className="label">{t("shop.sort")}</label>
        <select className="input" value={params.sort || "newest"} onChange={(e) => update("sort", e.target.value)}>
          {Object.entries(SORT_KEYS).map(([value, labelKey]) => (
            <option key={value} value={value}>
              {t(labelKey)}
            </option>
          ))}
        </select>
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-lg bg-white p-3 text-sm font-semibold text-stone-700 ring-1 ring-stone-200 hover:bg-orange-50">
        <input
          type="checkbox"
          className="h-5 w-5 rounded"
          checked={params.available === "true"}
          onChange={(e) => update("available", e.target.checked ? "true" : "")}
        />
        {t("shop.available_only")}
      </label>

      <div className="grid gap-2">
        <button type="button" className="btn-outline w-full" onClick={reset}>
          {t("common.reset")}
        </button>
        {onClose ? (
          <button type="button" className="btn-primary w-full" onClick={onClose}>
            {t("shop.show_results")}
          </button>
        ) : null}
      </div>

      <p className="rounded-lg bg-[#fff2df] p-3 text-xs font-bold leading-5 text-[#6f5447]">
        {t("shop.filter_note")}
      </p>
    </div>
  );
}
