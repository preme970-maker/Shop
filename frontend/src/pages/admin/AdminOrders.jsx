import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import {
  formatPrice,
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
} from "../../lib/format.js";

const STATUSES = ["new", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const qs = filter ? `?status=${filter}` : "";
      const data = await api(`/orders${qs}`, { auth: true });
      setOrders(Array.isArray(data) ? data : data.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function setStatus(id, status) {
    try {
      const updated = await api(`/orders/${id}/status`, {
        method: "PATCH",
        auth: true,
        body: { status },
      });
      setOrders((arr) => arr.map((o) => (o._id === id ? updated : o)));
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Orders</h1>
        <select
          className="input max-w-[200px]"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>
          ))}
        </select>
      </div>

      <div className="card divide-y">
        {orders.map((o) => (
          <div key={o._id}>
            <button
              type="button"
              onClick={() => setOpenId(openId === o._id ? null : o._id)}
              className="w-full text-left flex items-center justify-between px-4 py-3 hover:bg-neutral-50"
            >
              <div className="min-w-0">
                <div className="font-medium truncate">
                  {o.customerName} · {o.phone}
                </div>
                <div className="text-xs text-neutral-500">
                  {o.deliveryType === "delivery" ? `Delivery to ${o.city || "?"}` : "Pickup"} ·{" "}
                  {new Date(o.createdAt).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className={"badge " + (ORDER_STATUS_COLORS[o.status] || "")}>
                  {ORDER_STATUS_LABELS[o.status] || o.status}
                </span>
                <span className="font-semibold">{formatPrice(o.total)}</span>
              </div>
            </button>

            {openId === o._id ? (
              <div className="bg-neutral-50 px-4 py-3 grid md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-semibold mb-2">Customer</h3>
                  <div className="text-sm space-y-0.5">
                    <div>{o.customerName}</div>
                    <div>
                      <a href={`tel:${o.phone}`} className="text-blue-600 hover:underline">{o.phone}</a>
                      {" · "}
                      <a
                        href={`https://wa.me/${o.phone.replace(/[^0-9]/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-green-700 hover:underline"
                      >
                        WhatsApp
                      </a>
                    </div>
                    {o.deliveryType === "delivery" ? (
                      <div className="text-neutral-600">
                        {o.address}
                        {o.city ? `, ${o.city}` : ""}
                      </div>
                    ) : (
                      <div className="text-neutral-600">Pickup at store</div>
                    )}
                    {o.notes ? (
                      <div className="mt-1 text-xs text-neutral-500">Notes: {o.notes}</div>
                    ) : null}
                  </div>

                  <h3 className="text-sm font-semibold mt-4 mb-2">Update status</h3>
                  <div className="flex flex-wrap gap-2">
                    {STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStatus(o._id, s)}
                        className={
                          "rounded-full border px-3 py-1 text-xs " +
                          (o.status === s
                            ? "bg-ink text-white border-ink"
                            : "bg-white border-neutral-300 hover:bg-neutral-100")
                        }
                      >
                        {ORDER_STATUS_LABELS[s]}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-semibold mb-2">Items</h3>
                  <ul className="text-sm space-y-1">
                    {o.items.map((it, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span className="line-clamp-1">
                          {it.qty}× {it.name}
                          {it.size ? ` (${it.size})` : ""}
                          {it.color ? `, ${it.color}` : ""}
                        </span>
                        <span>{formatPrice(it.price * it.qty)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 text-sm space-y-0.5">
                    <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(o.subtotal)}</span></div>
                    {o.discount ? (
                      <div className="flex justify-between text-green-700">
                        <span>Discount{o.couponCode ? ` (${o.couponCode})` : ""}</span>
                        <span>−{formatPrice(o.discount)}</span>
                      </div>
                    ) : null}
                    <div className="flex justify-between"><span>Delivery</span><span>{formatPrice(o.deliveryFee)}</span></div>
                    <div className="flex justify-between font-semibold"><span>Total</span><span>{formatPrice(o.total)}</span></div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <Link to={`/admin/orders/${o._id}`} className="btn-outline text-xs">
                      Open detail
                    </Link>
                    <Link
                      to={`/admin/orders/${o._id}/print`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline text-xs"
                    >
                      Print
                    </Link>
                    {o.geo?.distanceKm != null ? (
                      <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-700">
                        ~{o.geo.distanceKm} km from store
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ))}
        {!loading && orders.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-neutral-500">No orders.</div>
        ) : null}
      </div>
    </div>
  );
}
