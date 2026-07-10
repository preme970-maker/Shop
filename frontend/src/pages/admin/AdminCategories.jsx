import { useEffect, useState } from "react";
import { api } from "../../api/client.js";

export default function AdminCategories() {
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState({ name: "", image: "", isActive: true });
  const [error, setError] = useState(null);

  async function load() {
    const data = await api("/categories");
    setItems(data);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function add(e) {
    e.preventDefault();
    setError(null);
    try {
      await api("/categories", { method: "POST", auth: true, body: draft });
      setDraft({ name: "", image: "", isActive: true });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function update(id, patch) {
    try {
      const updated = await api(`/categories/${id}`, { method: "PUT", auth: true, body: patch });
      setItems((arr) => arr.map((c) => (c._id === id ? updated : c)));
    } catch (err) {
      alert(err.message);
    }
  }

  async function remove(id) {
    if (!confirm("Delete this category?")) return;
    try {
      await api(`/categories/${id}`, { method: "DELETE", auth: true });
      setItems((arr) => arr.filter((c) => c._id !== id));
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Categories</h1>

      <form onSubmit={add} className="card p-4 grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
        <div>
          <label className="label">Name</label>
          <input required className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </div>
        <div>
          <label className="label">Image URL (optional)</label>
          <input className="input" value={draft.image} onChange={(e) => setDraft({ ...draft, image: e.target.value })} />
        </div>
        <button type="submit" className="btn-primary">Add category</button>
        {error ? <div className="sm:col-span-3 text-sm text-red-600">{error}</div> : null}
      </form>

      <div className="card divide-y">
        {items.map((c) => (
          <div key={c._id} className="flex items-center gap-3 px-4 py-3">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-neutral-100">
              {c.image ? <img src={c.image} alt="" className="h-full w-full object-cover" /> : null}
            </div>
            <input
              className="input max-w-[220px]"
              value={c.name}
              onChange={(e) =>
                setItems((arr) => arr.map((x) => (x._id === c._id ? { ...x, name: e.target.value } : x)))
              }
              onBlur={(e) => update(c._id, { name: e.target.value })}
            />
            <input
              className="input flex-1"
              placeholder="Image URL"
              value={c.image || ""}
              onChange={(e) =>
                setItems((arr) => arr.map((x) => (x._id === c._id ? { ...x, image: e.target.value } : x)))
              }
              onBlur={(e) => update(c._id, { image: e.target.value })}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={c.isActive}
                onChange={(e) => update(c._id, { isActive: e.target.checked })}
              />
              Active
            </label>
            <button type="button" className="btn-ghost text-red-600 hover:bg-red-50" onClick={() => remove(c._id)}>
              Delete
            </button>
          </div>
        ))}
        {items.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-neutral-500">No categories yet.</div>
        ) : null}
      </div>
    </div>
  );
}
