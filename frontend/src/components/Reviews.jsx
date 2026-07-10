import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { api } from "../api/client.js";
import { useI18n } from "../context/I18nContext.jsx";

function Stars({ value, onChange }) {
  const isInteractive = typeof onChange === "function";
  return (
    <div className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange?.(n)}
          className={
            (n <= Math.round(value) ? "text-amber-500" : "text-stone-300") +
            (isInteractive ? " cursor-pointer hover:text-amber-500" : " cursor-default")
          }
          aria-label={`${n} star`}
          disabled={!isInteractive}
        >
          <Star className={n <= Math.round(value) ? "h-5 w-5 fill-current" : "h-5 w-5"} />
        </button>
      ))}
    </div>
  );
}

export default function Reviews({ slug }) {
  const { t } = useI18n();
  const [data, setData] = useState({ items: [], average: null, count: 0 });
  const [form, setForm] = useState({ customerName: "", rating: 5, comment: "" });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [loadError, setLoadError] = useState("");

  async function load() {
    try {
      const res = await api(`/reviews/product/${slug}`);
      setData(res);
      setLoadError("");
    } catch (err) {
      setLoadError(err.message || "We could not load reviews.");
    }
  }

  useEffect(() => {
    if (slug) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api(`/reviews/product/${slug}`, { method: "POST", body: form });
      setForm({ customerName: "", rating: 5, comment: "" });
      setSuccess(true);
      await load();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold text-stone-950">{t("reviews.title")}</h2>
        {data.count > 0 ? (
          <div className="flex items-center gap-2 text-sm text-stone-600">
            <Stars value={data.average || 0} />
            <span>
              {data.average?.toFixed(1)} - {data.count}
            </span>
          </div>
        ) : (
          <span className="text-sm text-stone-500">{t("reviews.none")}</span>
        )}
      </div>

      {loadError ? <p className="mt-3 text-sm font-medium text-red-700">{loadError}</p> : null}

      <form onSubmit={handleSubmit} className="card mt-4 space-y-3 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">{t("reviews.name")}</label>
            <input
              required
              className="input"
              value={form.customerName}
              onChange={(e) => setForm((current) => ({ ...current, customerName: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">{t("reviews.rating")}</label>
            <Stars value={form.rating} onChange={(n) => setForm((current) => ({ ...current, rating: n }))} />
          </div>
        </div>
        <div>
          <label className="label">{t("reviews.comment")}</label>
          <textarea
            rows={3}
            className="input"
            value={form.comment}
            onChange={(e) => setForm((current) => ({ ...current, comment: e.target.value }))}
            placeholder={t("reviews.placeholder")}
          />
        </div>
        {error ? <div className="text-sm text-red-600">{error}</div> : null}
        {success ? <div className="text-sm text-green-700">{t("reviews.success")}</div> : null}
        <div className="flex justify-end">
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? t("reviews.submitting") : t("reviews.submit")}
          </button>
        </div>
      </form>

      <ul className="mt-6 space-y-4">
        {data.items.map((review) => (
          <li key={review._id} className="card p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Stars value={review.rating} />
                <span className="font-medium">{review.customerName}</span>
              </div>
              <span className="text-xs text-stone-500">
                {new Date(review.createdAt).toLocaleDateString()}
              </span>
            </div>
            {review.comment ? <p className="mt-2 whitespace-pre-line text-sm text-stone-700">{review.comment}</p> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
