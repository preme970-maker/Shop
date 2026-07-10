import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { formatPrice } from "../../lib/format.js";

const EMPTY = {
  code: "",
  type: "percent",
  value: 10,
  minSubtotal: 0,
  expiresAt: "",
  maxUses: "",
  isActive: true,
};

export default function AdminCoupons() {
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState(EMPTY);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    const data = await api("/coupons", { auth: true });
    setItems(data);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function add(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        ...draft,
        value: Number(draft.value),
        minSubtotal: Number(draft.minSubtotal) || 0,
        maxUses: draft.maxUses === "" ? null : Number(draft.maxUses),
        expiresAt: draft.expiresAt ? new Date(draft.expiresAt).toISOString() : null,
      };
      await api("/coupons", { method: "POST", auth: true, body: payload });
      setDraft(EMPTY);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function toggle(c) {
    const updated = await api(`/coupons/${c._id}`, {
      method: "PUT",
      auth: true,
      body: { isActive: !c.isActive },
    });
    setItems((arr) => arr.map((x) => (x._id === c._id ? updated : x)));
  }

  async function remove(id) {
    if (!confirm("Delete this coupon?")) return;
    await api(`/coupons/${id}`, { method: "DELETE", auth: true });
    setItems((arr) => arr.filter((c) => c._id !== id));
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Coupons</h1>

      <form onSubmit={add} className="card p-4 grid sm:grid-cols-6 gap-3">
        <div className="sm:col-span-2">
          <label className="label">Code</label>
          <input
            required
            className="input uppercase"
            value={draft.code}
            onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
          />
        </div>
        <div>
          <label className="label">Type</label>
          <select className="input" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })}>
            <option value="percent">Percent</option>
            <option value="fixed">Fixed</option>
          </select>
        </div>
        <div>
          <label className="label">{draft.type === "percent" ? "Value (%)" : "Value (TND)"}</label>
          <input
            type="number"
            min="0"
            step={draft.type === "percent" ? "1" : "0.01"}
            required
            className="input"
            value={draft.value}
            onChange={(e) => setDraft({ ...draft, value: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Min subtotal</label>
          <input
            type="number"
            min="0"
            className="input"
            value={draft.minSubtotal}
            onChange={(e) => setDraft({ ...draft, minSubtotal: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Max uses</label>
          <input
            type="number"
            min="0"
            className="input"
            value={draft.maxUses}
            onChange={(e) => setDraft({ ...draft, maxUses: e.target.value })}
            placeholder="∞"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="label">Expires at (optional)</label>
          <input
            type="datetime-local"
            className="input"
            value={draft.expiresAt}
            onChange={(e) => setDraft({ ...draft, expiresAt: e.target.value })}
          />
        </div>
        <div className="sm:col-span-3 flex items-end">
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? "Adding…" : "Add coupon"}
          </button>
        </div>
        {error ? <div className="sm:col-span-6 text-sm text-red-600">{error}</div> : null}
      </form>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-neutral-600">
            <tr>
              <th className="text-left font-medium px-4 py-2">Code</th>
              <th className="text-left font-medium px-4 py-2">Discount</th>
              <th className="text-right font-medium px-4 py-2 hidden sm:table-cell">Min</th>
              <th className="text-right font-medium px-4 py-2 hidden md:table-cell">Used / Max</th>
              <th className="text-left font-medium px-4 py-2 hidden md:table-cell">Expires</th>
              <th className="text-center font-medium px-4 py-2">Active</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-2 font-mono">{c.code}</td>
                <td className="px-4 py-2">
                  {c.type === "percent" ? `${c.value}%` : formatPrice(c.value)}
                </td>
                <td className="px-4 py-2 text-right hidden sm:table-cell">
                  {c.minSubtotal ? formatPrice(c.minSubtotal) : "—"}
                </td>
                <td className="px-4 py-2 text-right hidden md:table-cell">
                  {c.usedCount} / {c.maxUses ?? "∞"}
                </td>
                <td className="px-4 py-2 hidden md:table-cell text-neutral-600">
                  {c.expiresAt ? new Date(c.expiresAt).toLocaleString() : "—"}
                </td>
                <td className="px-4 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => toggle(c)}
                    className={
                      "inline-flex items-center rounded-full px-2 py-0.5 text-xs " +
                      (c.isActive
                        ? "bg-green-100 text-green-800"
                        : "bg-neutral-200 text-neutral-700")
                    }
                  >
                    {c.isActive ? "Yes" : "No"}
                  </button>
                </td>
                <td className="px-4 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => remove(c._id)}
                    className="btn-ghost text-xs text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-neutral-500">
                  No coupons yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
