import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../../api/client.js";
import { useSettings } from "../../context/SettingsContext.jsx";
import { formatPrice, ORDER_STATUS_LABELS } from "../../lib/format.js";

export default function AdminOrderPrint() {
  const { id } = useParams();
  const { settings } = useSettings();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api(`/orders/${id}`, { auth: true })
      .then(setOrder)
      .catch((err) => setError(err.message));
  }, [id]);

  useEffect(() => {
    if (order) {
      const t = setTimeout(() => window.print(), 300);
      return () => clearTimeout(t);
    }
  }, [order]);

  if (error) return <div className="p-8 text-red-600">{error}</div>;
  if (!order) return <div className="p-8 text-neutral-500">Loading…</div>;

  return (
    <div className="mx-auto max-w-2xl p-8 print:p-0 text-sm">
      <style>{`@media print { .no-print { display: none !important; } body { background: white; } }`}</style>
      <div className="no-print mb-4 flex justify-end">
        <button type="button" className="btn-primary" onClick={() => window.print()}>
          Print
        </button>
      </div>

      <div className="flex items-start justify-between border-b pb-3 mb-3">
        <div>
          <div className="text-lg font-semibold">{settings?.businessName || "Local Clothing Shop"}</div>
          {settings?.address ? <div className="text-xs text-neutral-600">{settings.address}</div> : null}
          {settings?.phone ? <div className="text-xs text-neutral-600">{settings.phone}</div> : null}
        </div>
        <div className="text-right">
          <div className="font-semibold">Order</div>
          <div className="font-mono text-xs">#{order._id}</div>
          <div className="text-xs text-neutral-600">
            {new Date(order.createdAt).toLocaleString()}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <div className="text-xs text-neutral-500">Customer</div>
          <div className="font-medium">{order.customerName}</div>
          <div>{order.phone}</div>
        </div>
        <div>
          <div className="text-xs text-neutral-500">Method</div>
          <div className="font-medium">
            {order.deliveryType === "delivery" ? "Cash on delivery" : "Cash at pickup"}
          </div>
          <div>Status: {ORDER_STATUS_LABELS[order.status] || order.status}</div>
        </div>
        {order.deliveryType === "delivery" ? (
          <div className="col-span-2">
            <div className="text-xs text-neutral-500">Address</div>
            <div>
              {order.address}
              {order.city ? `, ${order.city}` : ""}
            </div>
            {order.geo?.distanceKm != null ? (
              <div className="text-xs text-neutral-500">~{order.geo.distanceKm} km from store</div>
            ) : null}
          </div>
        ) : null}
        {order.notes ? (
          <div className="col-span-2">
            <div className="text-xs text-neutral-500">Notes</div>
            <div>{order.notes}</div>
          </div>
        ) : null}
      </div>

      <table className="w-full border-t">
        <thead>
          <tr className="text-xs text-neutral-500">
            <th className="text-left py-2">Item</th>
            <th className="text-center py-2">Qty</th>
            <th className="text-right py-2">Price</th>
            <th className="text-right py-2">Line</th>
          </tr>
        </thead>
        <tbody className="border-t">
          {order.items.map((it, i) => (
            <tr key={i} className="border-b">
              <td className="py-2">
                {it.name}
                <div className="text-xs text-neutral-500">
                  {[it.size, it.color].filter(Boolean).join(" · ")}
                </div>
              </td>
              <td className="text-center">{it.qty}</td>
              <td className="text-right">{formatPrice(it.price)}</td>
              <td className="text-right">{formatPrice(it.price * it.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 ml-auto w-64 space-y-1">
        <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
        {order.discount ? (
          <div className="flex justify-between"><span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span><span>−{formatPrice(order.discount)}</span></div>
        ) : null}
        <div className="flex justify-between"><span>Delivery</span><span>{formatPrice(order.deliveryFee)}</span></div>
        <div className="flex justify-between border-t pt-1 font-semibold"><span>Total</span><span>{formatPrice(order.total)}</span></div>
      </div>

      <div className="mt-8 text-center text-xs text-neutral-500">
        Thank you for your order!
      </div>
    </div>
  );
}
