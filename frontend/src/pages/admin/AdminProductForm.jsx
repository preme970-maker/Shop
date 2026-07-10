import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, uploadImage } from "../../api/client.js";

const EMPTY = {
  name: "",
  description: "",
  price: 0,
  oldPrice: null,
  category: "",
  images: [],
  sizes: [],
  colors: [],
  stock: 0,
  variants: [],
  tags: [],
  isAvailable: true,
  isFeatured: false,
  isNew: false,
};

function csv(value) {
  return Array.isArray(value) ? value.join(", ") : "";
}
function parseCsv(value) {
  return String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function AdminProductForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [images, setImages] = useState([]);
  const [sizesText, setSizesText] = useState("");
  const [colorsText, setColorsText] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [variants, setVariants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api("/categories").then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    setLoading(true);
    api(`/products/by-id/${id}`, { auth: true })
      .then((p) => {
        if (cancelled) return;
        setForm({
          name: p.name,
          description: p.description || "",
          price: p.price,
          oldPrice: p.oldPrice ?? null,
          category: p.category?._id || "",
          images: p.images || [],
          sizes: p.sizes || [],
          colors: p.colors || [],
          stock: p.stock,
          isAvailable: p.isAvailable,
          isFeatured: p.isFeatured,
          isNew: p.isNew,
        });
        setImages(p.images || []);
        setSizesText(csv(p.sizes));
        setColorsText(csv(p.colors));
        setTagsText(csv(p.tags));
        setVariants(p.variants || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  function set(name, value) {
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        oldPrice: form.oldPrice === null || form.oldPrice === "" ? null : Number(form.oldPrice),
        stock: Number(form.stock),
        category: form.category || null,
        images,
        sizes: parseCsv(sizesText),
        colors: parseCsv(colorsText),
        tags: parseCsv(tagsText),
        variants: variants
          .filter((v) => v.size || v.color || Number(v.stock) > 0)
          .map((v) => ({
            size: v.size || "",
            color: v.color || "",
            stock: Math.max(0, Number(v.stock) || 0),
            sku: v.sku || "",
          })),
      };
      const result = isNew
        ? await api("/products", { method: "POST", auth: true, body: payload })
        : await api(`/products/${id}`, { method: "PUT", auth: true, body: payload });
      navigate("/admin/products");
      void result;
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="text-sm text-neutral-500">Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{isNew ? "Add product" : "Edit product"}</h1>
        <Link to="/admin/products" className="btn-ghost">Back</Link>
      </div>

      <form onSubmit={handleSubmit} className="card p-5 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label">Name</label>
            <input required className="input" value={form.name} onChange={(e) => set("name", e.target.value)} />
          </div>
          <div>
            <label className="label">Price (TND)</label>
            <input type="number" min="0" step="0.01" required className="input" value={form.price} onChange={(e) => set("price", e.target.value)} />
          </div>
          <div>
            <label className="label">Old price (optional)</label>
            <input type="number" min="0" step="0.01" className="input" value={form.oldPrice ?? ""} onChange={(e) => set("oldPrice", e.target.value === "" ? null : e.target.value)} />
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category || ""} onChange={(e) => set("category", e.target.value)}>
              <option value="">Uncategorized</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Stock</label>
            <input type="number" min="0" required className="input" value={form.stock} onChange={(e) => set("stock", e.target.value)} />
          </div>
          <div>
            <label className="label">Sizes (comma separated)</label>
            <input className="input" value={sizesText} onChange={(e) => setSizesText(e.target.value)} placeholder="S, M, L" />
          </div>
          <div>
            <label className="label">Colors (comma separated)</label>
            <input className="input" value={colorsText} onChange={(e) => setColorsText(e.target.value)} placeholder="Black, White" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Tags (comma separated)</label>
            <input className="input" value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="summer, casual" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Description</label>
            <textarea rows={4} className="input" value={form.description} onChange={(e) => set("description", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Images</label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {images.map((src, i) => (
                <div key={src + i} className="relative group aspect-square overflow-hidden rounded-lg border border-neutral-200">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    className="absolute right-1 top-1 rounded-full bg-white/90 px-2 py-0.5 text-xs opacity-0 group-hover:opacity-100 transition"
                    onClick={() => setImages((arr) => arr.filter((_, idx) => idx !== i))}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="aspect-square rounded-lg border-2 border-dashed border-neutral-300 text-sm text-neutral-500 hover:bg-neutral-50"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? "Uploading…" : "+ Upload"}
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={async (e) => {
                const files = Array.from(e.target.files || []);
                if (files.length === 0) return;
                setUploading(true);
                setError(null);
                try {
                  const uploaded = [];
                  for (const f of files) {
                    const r = await uploadImage(f);
                    uploaded.push(r.url);
                  }
                  setImages((arr) => [...arr, ...uploaded]);
                } catch (err) {
                  setError(err.message);
                } finally {
                  setUploading(false);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }
              }}
            />
            <p className="mt-1 text-xs text-neutral-500">
              Drop in product photos. Max 5 MB each. Stored locally by default, or pushed to Cloudinary if configured.
            </p>
          </div>
        </div>

        <div className="space-y-2 border-t pt-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Per-variant stock (optional)</h3>
              <p className="text-xs text-neutral-500">
                If set, stock is tracked per size×color combo. Leave empty to use the
                product-level stock above.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-outline text-xs"
                onClick={() => {
                  const sizes = parseCsv(sizesText);
                  const colors = parseCsv(colorsText);
                  if (sizes.length === 0 && colors.length === 0) {
                    alert("Add sizes or colors first");
                    return;
                  }
                  const grid = [];
                  const sList = sizes.length ? sizes : [""];
                  const cList = colors.length ? colors : [""];
                  for (const s of sList) {
                    for (const c of cList) {
                      const existing = variants.find((v) => v.size === s && v.color === c);
                      grid.push(existing || { size: s, color: c, stock: 0, sku: "" });
                    }
                  }
                  setVariants(grid);
                }}
              >
                Build grid from sizes×colors
              </button>
              <button
                type="button"
                className="btn-outline text-xs"
                onClick={() => setVariants((v) => [...v, { size: "", color: "", stock: 0, sku: "" }])}
              >
                + Add row
              </button>
            </div>
          </div>
          {variants.length > 0 ? (
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-neutral-50 text-left text-xs text-neutral-600">
                  <tr>
                    <th className="px-3 py-2">Size</th>
                    <th className="px-3 py-2">Color</th>
                    <th className="px-3 py-2 text-right">Stock</th>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {variants.map((v, i) => (
                    <tr key={i}>
                      <td className="px-3 py-1">
                        <input
                          className="input text-sm"
                          value={v.size}
                          onChange={(e) =>
                            setVariants((arr) =>
                              arr.map((x, idx) => (idx === i ? { ...x, size: e.target.value } : x)),
                            )
                          }
                        />
                      </td>
                      <td className="px-3 py-1">
                        <input
                          className="input text-sm"
                          value={v.color}
                          onChange={(e) =>
                            setVariants((arr) =>
                              arr.map((x, idx) => (idx === i ? { ...x, color: e.target.value } : x)),
                            )
                          }
                        />
                      </td>
                      <td className="px-3 py-1">
                        <input
                          type="number"
                          min={0}
                          className="input text-sm text-right"
                          value={v.stock}
                          onChange={(e) =>
                            setVariants((arr) =>
                              arr.map((x, idx) =>
                                idx === i ? { ...x, stock: e.target.value } : x,
                              ),
                            )
                          }
                        />
                      </td>
                      <td className="px-3 py-1">
                        <input
                          className="input text-sm"
                          value={v.sku || ""}
                          onChange={(e) =>
                            setVariants((arr) =>
                              arr.map((x, idx) => (idx === i ? { ...x, sku: e.target.value } : x)),
                            )
                          }
                        />
                      </td>
                      <td className="px-3 py-1 text-right">
                        <button
                          type="button"
                          className="text-xs text-red-600 hover:underline"
                          onClick={() =>
                            setVariants((arr) => arr.filter((_, idx) => idx !== i))
                          }
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isAvailable} onChange={(e) => set("isAvailable", e.target.checked)} />
            Available
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} />
            Featured
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isNew} onChange={(e) => set("isNew", e.target.checked)} />
            New arrival
          </label>
        </div>

        {error ? (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
        ) : null}

        <div className="flex justify-end gap-2">
          <Link to="/admin/products" className="btn-ghost">Cancel</Link>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? "Saving…" : "Save product"}
          </button>
        </div>
      </form>
    </div>
  );
}
