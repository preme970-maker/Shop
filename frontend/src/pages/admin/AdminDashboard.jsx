import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { formatPrice, ORDER_STATUS_LABELS } from "../../lib/format.js";

function Sparkline({ data, height = 60 }) {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data.map((d) => d.value), 1);
  const w = 600;
  const h = height;
  const step = w / Math.max(1, data.length - 1);
  const points = data.map((d, i) => {
    const x = i * step;
    const y = h - (d.value / max) * (h - 8) - 4;
    return [x, y];
  });
  const path = points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${path} L ${w} ${h} L 0 ${h} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-16">
      <path d={area} fill="rgba(17,17,17,0.08)" />
      <path d={path} fill="none" stroke="#111" strokeWidth="1.5" />
    </svg>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    Promise.all([
      api("/analytics/dashboard", { auth: true }),
      api("/orders", { auth: true }),
    ])
      .then(([s, o]) => {
        setStats(s);
        const orderItems = Array.isArray(o) ? o : o.items || [];
        setOrders(orderItems.slice(0, 6));
      })
      .catch(() => {});
  }, []);

  if (!stats) {
    return <div className="text-sm text-neutral-500">Loading…</div>;
  }

  const newCount = stats.statusCounts.new || 0;
  const totalOrders = stats.totals.orders;
  const totalRevenue = stats.totals.revenue;
  const ordersSeries = stats.daily.map((d) => ({ label: d.date, value: d.orders }));
  const revenueSeries = stats.daily.map((d) => ({ label: d.date, value: d.revenue }));
  const last30Orders = stats.daily.reduce((s, d) => s + d.orders, 0);
  const last30Revenue = stats.daily.reduce((s, d) => s + d.revenue, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Dashboard</h1>

      <div className="grid sm:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="text-xs text-neutral-500">New orders</div>
          <div className="text-2xl font-semibold">{newCount}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-neutral-500">Orders (all-time)</div>
          <div className="text-2xl font-semibold">{totalOrders}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-neutral-500">Revenue (delivered)</div>
          <div className="text-2xl font-semibold">{formatPrice(totalRevenue)}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-neutral-500">Low-stock items</div>
          <div className="text-2xl font-semibold">{stats.lowStock.length}</div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card p-4">
          <div className="flex items-baseline justify-between">
            <div className="text-sm font-medium">Orders, last 30 days</div>
            <div className="text-xs text-neutral-500">{last30Orders} total</div>
          </div>
          <Sparkline data={ordersSeries} />
        </div>
        <div className="card p-4">
          <div className="flex items-baseline justify-between">
            <div className="text-sm font-medium">Revenue, last 30 days</div>
            <div className="text-xs text-neutral-500">{formatPrice(last30Revenue)}</div>
          </div>
          <Sparkline data={revenueSeries} />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card p-4">
          <div className="text-sm font-medium mb-3">Top sellers</div>
          {stats.topProducts.length === 0 ? (
            <div className="text-sm text-neutral-500">Not enough data yet.</div>
          ) : (
            <ul className="text-sm divide-y">
              {stats.topProducts.map((p) => (
                <li key={p.id} className="py-2 flex justify-between">
                  <span className="truncate pr-2">{p.name}</span>
                  <span className="text-neutral-600">{p.qty} sold · {formatPrice(p.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-4">
          <div className="text-sm font-medium mb-3">Low stock</div>
          {stats.lowStock.length === 0 ? (
            <div className="text-sm text-neutral-500">Inventory looks healthy.</div>
          ) : (
            <ul className="text-sm divide-y">
              {stats.lowStock.map((p) => (
                <li key={p._id} className="py-2 flex items-center justify-between gap-2">
                  <Link to={`/admin/products/${p._id}`} className="truncate hover:underline">
                    {p.name}
                  </Link>
                  <span className="text-amber-700 font-medium">{p.stock} left</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-4 py-3 border-b text-sm font-medium">Recent orders</div>
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-neutral-600">
            <tr>
              <th className="text-left font-medium px-4 py-2">Order</th>
              <th className="text-left font-medium px-4 py-2">Customer</th>
              <th className="text-left font-medium px-4 py-2">Status</th>
              <th className="text-right font-medium px-4 py-2">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {orders.map((o) => (
              <tr key={o._id}>
                <td className="px-4 py-2 font-mono text-xs">{o._id.slice(-6)}</td>
                <td className="px-4 py-2">{o.customerName}</td>
                <td className="px-4 py-2">{ORDER_STATUS_LABELS[o.status] || o.status}</td>
                <td className="px-4 py-2 text-right">{formatPrice(o.total)}</td>
              </tr>
            ))}
            {orders.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-neutral-500">No orders yet.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
