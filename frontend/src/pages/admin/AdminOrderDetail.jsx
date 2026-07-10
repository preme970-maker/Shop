import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api/client.js";
import {
  formatPrice,
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
} from "../../lib/format.js";

const STATUSES = ["new", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"];

export default function AdminOrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [notes, setNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  async function load() {
    try {
      const data = await api(`/orders/${id}`, { auth: true });
      setOrder(data);
      setNotes(data.adminNotes || "");
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function setStatus(status) {
    try {
      const updated = await api(`/orders/${id}/status`, {
        method: "PATCH",
        auth: true,
        body: { status },
      });
      setOrder(updated);
    } catch (err) {
      alert(err.message);
    }
  }

  async function saveNotes(e) {
    e.preventDefault();
    setSavingNotes(true);
    try {
      const updated = await api(`/orders/${id}/notes`, {
        method: "PATCH",
        auth: true,
        body: { adminNotes: notes },
      });
      setOrder(updated);
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingNotes(false);
    }
  }

  if (error) return <div className="text-sm text-red-600">{error}</div>;
  if (!order) return <div className="text-sm text-neutral-500">…</div>;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link to="/admin/orders" className="text-xs text-neutral-500 hover:text-ink">
            ← All orders
          </Link>
          <h1 className="text-xl font-semibold mt-1">Order #{order._id}</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className={"badge " + (ORDER_STATUS_COLORS[order.status] || "")}>
            {ORDER_STATUS_LABELS[order.status] || order.status}
          </span>
          <Link
            to={`/admin/orders/${order._id}/print`}
            target="_blank"
            rel="noreferrer"
            className="btn-outline text-xs"
          >
            Print
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card p-4 space-y-2">
          <h2 className="text-sm font-semibold">Customer</h2>
          <div>{order.customerName}</div>
          <div className="text-sm">
            <a href={`tel:${order.phone}`} className="text-blue-600 hover:underline">{order.phone}</a>
            {" · "}
            <a
              href={`https://wa.me/${order.phone.replace(/[^0-9]/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className="text-green-700 hover:underline"
            >
              WhatsApp
            </a>
          </div>
          {order.customerEmail ? (
            <div className="text-sm">
              <a href={`mailto:${order.customerEmail}`} className="text-blue-600 hover:underline">
                {order.customerEmail}
              </a>
            </div>
          ) : null}
          {order.deliveryType === "delivery" ? (
            <div className="text-sm text-neutral-600">
              {order.address}, {order.city}
              {order.geo?.distanceKm != null ? (
                <span className="ml-2 text-xs text-blue-700">
                  (~{order.geo.distanceKm} km)
                </span>
              ) : null}
            </div>
          ) : (
            <div className="text-sm text-neutral-600">Pickup at store</div>
          )}
          {order.notes ? (
            <div className="text-xs text-neutral-500">Customer notes: {order.notes}</div>
          ) : null}

          <h3 className="text-sm font-semibold pt-3">Update status</h3>
          <div className="flex flex-wrap gap-2">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={
                  "rounded-full border px-3 py-1 text-xs " +
                  (order.status === s
                    ? "bg-ink text-white border-ink"
                    : "bg-white border-neutral-300 hover:bg-neutral-100")
                }
              >
                {ORDER_STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        <div className="card p-4 space-y-2">
          <h2 className="text-sm font-semibold">Items</h2>
          <ul className="text-sm space-y-1">
            {order.items.map((it, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span>
                  {it.qty}× {it.name}
                  {it.size ? ` (${it.size})` : ""}
                  {it.color ? `, ${it.color}` : ""}
                </span>
                <span>{formatPrice(it.price * it.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="pt-2 text-sm space-y-0.5 border-t">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
            {order.discount ? (
              <div className="flex justify-between text-green-700">
                <span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span>
                <span>−{formatPrice(order.discount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between"><span>Delivery</span><span>{formatPrice(order.deliveryFee)}</span></div>
            <div className="flex justify-between font-semibold"><span>Total</span><span>{formatPrice(order.total)}</span></div>
          </div>
        </div>
      </div>

      <form onSubmit={saveNotes} className="card p-4 space-y-2">
        <h2 className="text-sm font-semibold">Admin notes (private)</h2>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          className="input"
          placeholder="Internal notes — not visible to the customer"
          maxLength={2000}
        />
        <div className="flex justify-end">
          <button type="submit" disabled={savingNotes} className="btn-primary">
            {savingNotes ? "…" : "Save notes"}
          </button>
        </div>
      </form>

      <div className="card p-4">
        <h2 className="text-sm font-semibold mb-2">Activity</h2>
        {order.activity?.length ? (
          <ol className="space-y-1 text-sm">
            {order.activity.map((a, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span>
                  {a.message}
                  {a.by ? ` — ${a.by}` : ""}
                </span>
                <span className="text-xs text-neutral-500">
                  {a.at ? new Date(a.at).toLocaleString() : ""}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <div className="text-sm text-neutral-500">No activity yet.</div>
        )}
      </div>
    </div>
  );
}
