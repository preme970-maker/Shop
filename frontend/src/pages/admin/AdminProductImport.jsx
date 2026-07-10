import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";

const SAMPLE = `name,price,oldPrice,category,sizes,colors,stock,description,images,featured,new,tags
Linen Shirt,59,69,Men,S|M|L|XL,White|Beige,12,"Lightweight summer shirt",https://placehold.co/600x800,1,1,summer|shirt
Cargo Pants,79,,Men,30|32|34,Olive|Black,8,Tactical fit cargo pants,https://placehold.co/600x800,0,0,bottoms`;

export default function AdminProductImport() {
  const [csv, setCsv] = useState(SAMPLE);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setSubmitting(true);
    try {
      const data = await api("/products/import-csv", {
        method: "POST",
        auth: true,
        body: { csv },
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function loadFile(file) {
    const reader = new FileReader();
    reader.onload = () => setCsv(String(reader.result || ""));
    reader.readAsText(file);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Import products from CSV</h1>
        <Link to="/admin/products" className="btn-outline">Back</Link>
      </div>

      <div className="card p-5 space-y-3 text-sm">
        <p className="text-neutral-600">
          Paste or upload a CSV. The first row is the header. Required columns: <b>name</b>,{" "}
          <b>price</b>. Supported columns: <code>name, slug, price, oldPrice, category, sizes,
          colors, stock, description, images, featured, new, tags</code>. Use <code>|</code> to
          separate multiple sizes, colors, images, or tags. Category can be a name or slug
          (must already exist).
        </p>
        <div>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => e.target.files?.[0] && loadFile(e.target.files[0])}
            className="text-sm"
          />
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <textarea
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          className="input min-h-[300px] font-mono text-xs"
          placeholder="Paste CSV here…"
        />
        <div className="flex items-center justify-end gap-3">
          {error ? <div className="text-sm text-red-600">{error}</div> : null}
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? "Importing…" : "Import"}
          </button>
        </div>
      </form>

      {result ? (
        <div className="card p-5 space-y-3">
          <div className="text-sm">
            <b>{result.created}</b> product(s) created.
          </div>
          {result.errors?.length ? (
            <div>
              <div className="text-sm font-medium text-red-600 mb-1">
                {result.errors.length} row(s) failed:
              </div>
              <ul className="list-disc pl-5 text-sm space-y-1">
                {result.errors.map((e, i) => (
                  <li key={i}>
                    Row {e.row}: {e.error}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
