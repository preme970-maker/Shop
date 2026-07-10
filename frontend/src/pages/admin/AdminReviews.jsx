import { useEffect, useState } from "react";
import { api } from "../../api/client.js";

export default function AdminReviews() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");

  async function load() {
    const qs = filter === "all" ? "" : `?approved=${filter === "approved" ? "true" : "false"}`;
    const data = await api(`/reviews${qs}`, { auth: true });
    setItems(Array.isArray(data) ? data : data.items || []);
  }

  useEffect(() => {
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function setApproved(id, value) {
    const updated = await api(`/reviews/${id}`, {
      method: "PATCH",
      auth: true,
      body: { isApproved: value },
    });
    setItems((arr) => arr.map((r) => (r._id === id ? { ...r, ...updated } : r)));
  }

  async function remove(id) {
    if (!confirm("Delete this review?")) return;
    await api(`/reviews/${id}`, { method: "DELETE", auth: true });
    setItems((arr) => arr.filter((r) => r._id !== id));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Reviews</h1>
        <select
          className="input max-w-[200px]"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All</option>
          <option value="approved">Approved</option>
          <option value="pending">Hidden / pending</option>
        </select>
      </div>

      <div className="card divide-y">
        {items.map((r) => (
          <div key={r._id} className="px-4 py-3 flex gap-3">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
              {r.product?.images?.[0] ? (
                <img src={r.product.images[0]} alt="" className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-amber-500">{"★".repeat(r.rating)}</span>
                <span className="font-medium">{r.customerName}</span>
                {r.product ? (
                  <span className="text-neutral-500">on {r.product.name}</span>
                ) : null}
                <span className="text-xs text-neutral-400 ml-auto">
                  {new Date(r.createdAt).toLocaleDateString()}
                </span>
              </div>
              {r.comment ? (
                <p className="mt-1 text-sm text-neutral-700 whitespace-pre-line">{r.comment}</p>
              ) : null}
            </div>
            <div className="flex items-start gap-2">
              <button
                type="button"
                onClick={() => setApproved(r._id, !r.isApproved)}
                className={
                  "rounded-full border px-3 py-1 text-xs " +
                  (r.isApproved
                    ? "bg-green-100 border-green-300 text-green-800"
                    : "bg-neutral-100 border-neutral-300 text-neutral-700")
                }
              >
                {r.isApproved ? "Visible" : "Hidden"}
              </button>
              <button
                type="button"
                onClick={() => remove(r._id)}
                className="btn-ghost text-xs text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-neutral-500">No reviews.</div>
        ) : null}
      </div>
    </div>
  );
}
