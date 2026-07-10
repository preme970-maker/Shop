import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { formatPrice } from "../../lib/format.js";

export default function AdminProducts() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const data = await api("/products?limit=100&sort=newest");
      setItems(data.items);
    } catch (err) {
      setError(err.message || "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(id) {
    if (!confirm("Delete this product?")) return;
    try {
      await api(`/products/${id}`, { method: "DELETE", auth: true });
      setItems((arr) => arr.filter((p) => p._id !== id));
    } catch (err) {
      alert(err.message);
    }
  }

  async function toggleAvailable(p) {
    try {
      const updated = await api(`/products/${p._id}`, {
        method: "PUT",
        auth: true,
        body: { isAvailable: !p.isAvailable },
      });
      setItems((arr) => arr.map((x) => (x._id === p._id ? updated : x)));
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Products</h1>
        <div className="flex gap-2">
          <Link to="/admin/products/import" className="btn-outline">Import CSV</Link>
          <Link to="/admin/products/new" className="btn-primary">Add product</Link>
        </div>
      </div>

      {error ? <div className="text-sm text-red-600">{error}</div> : null}

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-neutral-600">
            <tr>
              <th className="text-left font-medium px-4 py-2">Name</th>
              <th className="text-left font-medium px-4 py-2 hidden md:table-cell">Category</th>
              <th className="text-right font-medium px-4 py-2">Price</th>
              <th className="text-right font-medium px-4 py-2">Stock</th>
              <th className="text-center font-medium px-4 py-2">Available</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((p) => (
              <tr key={p._id}>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-neutral-100">
                      {p.images?.[0] ? (
                        <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-neutral-500">/{p.slug}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2 hidden md:table-cell text-neutral-600">
                  {p.category?.name || "—"}
                </td>
                <td className="px-4 py-2 text-right">{formatPrice(p.price)}</td>
                <td className="px-4 py-2 text-right">{p.stock}</td>
                <td className="px-4 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => toggleAvailable(p)}
                    className={
                      "inline-flex items-center rounded-full px-2 py-0.5 text-xs " +
                      (p.isAvailable
                        ? "bg-green-100 text-green-800"
                        : "bg-neutral-200 text-neutral-700")
                    }
                  >
                    {p.isAvailable ? "Yes" : "No"}
                  </button>
                </td>
                <td className="px-4 py-2 text-right">
                  <div className="flex justify-end gap-2">
                    <Link to={`/admin/products/${p._id}`} className="btn-ghost text-xs">
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(p._id)}
                      className="btn-ghost text-xs text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">
                  No products yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
