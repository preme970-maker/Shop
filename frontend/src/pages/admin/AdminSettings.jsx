import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { useSettings } from "../../context/SettingsContext.jsx";
import { TUNISIA_CITIES } from "../../data/tunisiaCities.js";

const FIELDS = [
  { name: "businessName", label: "Business name" },
  { name: "marketTagline", label: "Short brand tagline" },
  { name: "marketLocation", label: "Marketplace location shown in the header/map" },
  { name: "phone", label: "Phone" },
  { name: "whatsapp", label: "WhatsApp number (digits only, with country code)" },
  { name: "address", label: "Store address" },
  { name: "heroTitle", label: "Hero title" },
  { name: "heroSubtitle", label: "Hero subtitle" },
  { name: "heroImage", label: "Hero image URL" },
  { name: "communityTitle", label: "Community panel title" },
  { name: "communityText", label: "Community panel text" },
  { name: "newsletterTitle", label: "Newsletter title" },
  { name: "newsletterSubtitle", label: "Newsletter subtitle" },
  { name: "deliveryNotice", label: "Delivery notice (shown at checkout)" },
];

export default function AdminSettings() {
  const { refresh } = useSettings();
  const [values, setValues] = useState(null);
  const [deliveryAreas, setDeliveryAreas] = useState([]);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api("/settings").then((s) => {
      setValues(s);
      setDeliveryAreas(s.deliveryAreas || []);
    });
  }, []);

  if (!values) return <div className="text-sm text-neutral-500">Loading…</div>;

  function set(name, value) {
    setValues((v) => ({ ...v, [name]: value }));
  }

  function toggleArea(city) {
    setDeliveryAreas((areas) =>
      areas.includes(city) ? areas.filter((area) => area !== city) : [...areas, city],
    );
  }

  async function save(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        businessName: values.businessName,
        marketTagline: values.marketTagline,
        marketLocation: values.marketLocation,
        marketRadiusMiles: Number(values.marketRadiusMiles) || 10,
        phone: values.phone,
        whatsapp: values.whatsapp,
        address: values.address,
        heroTitle: values.heroTitle,
        heroSubtitle: values.heroSubtitle,
        heroImage: values.heroImage,
        communityTitle: values.communityTitle,
        communityText: values.communityText,
        newsletterTitle: values.newsletterTitle,
        newsletterSubtitle: values.newsletterSubtitle,
        deliveryNotice: values.deliveryNotice,
        deliveryAreas,
        deliveryFee: Number(values.deliveryFee) || 0,
        deliveryEnabled: !!values.deliveryEnabled,
        pickupEnabled: !!values.pickupEnabled,
        useDistanceCheck: !!values.useDistanceCheck,
        storeLat: values.storeLat === "" || values.storeLat == null ? null : Number(values.storeLat),
        storeLng: values.storeLng === "" || values.storeLng == null ? null : Number(values.storeLng),
        deliveryRadiusKm: Number(values.deliveryRadiusKm) || 0,
        lowStockThreshold: Number(values.lowStockThreshold) || 0,
        primaryColor: values.primaryColor || "",
        accentColor: values.accentColor || "",
        logoUrl: values.logoUrl || "",
        socialFacebook: values.socialFacebook || "",
        socialInstagram: values.socialInstagram || "",
        socialTiktok: values.socialTiktok || "",
        notifyEmail: values.notifyEmail || "",
      };
      const updated = await api("/settings", { method: "PUT", auth: true, body: payload });
      setValues(updated);
      setDeliveryAreas(updated.deliveryAreas || []);
      setSavedAt(new Date());
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Settings</h1>
      <form onSubmit={save} className="card p-5 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          {FIELDS.map((f) => (
            <div
              key={f.name}
              className={
                [
                  "address",
                  "marketLocation",
                  "heroSubtitle",
                  "communityText",
                  "newsletterSubtitle",
                  "deliveryNotice",
                  "heroImage",
                ].includes(f.name)
                  ? "sm:col-span-2"
                  : ""
              }
            >
              <label className="label">{f.label}</label>
              <input
                className="input"
                value={values[f.name] || ""}
                onChange={(e) => set(f.name, e.target.value)}
              />
            </div>
          ))}
        </div>

        <hr className="border-neutral-200" />

        <h2 className="text-sm font-semibold">Delivery</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label">Allowed delivery cities</label>
            <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto rounded-lg border border-neutral-200 bg-white p-3 sm:grid-cols-3">
              {TUNISIA_CITIES.map((city) => (
                <label key={city} className="flex items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-neutral-50">
                  <input
                    type="checkbox"
                    checked={deliveryAreas.includes(city)}
                    onChange={() => toggleArea(city)}
                  />
                  {city}
                </label>
              ))}
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              Customers can choose any selected city at checkout. Leave every city unchecked to allow the full Tunisia list.
            </p>
          </div>
          <div>
            <label className="label">Delivery fee (TND)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              className="input"
              value={values.deliveryFee ?? 0}
              onChange={(e) => set("deliveryFee", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Marketplace search radius (miles)</label>
            <input
              type="number"
              min="1"
              max="100"
              className="input"
              value={values.marketRadiusMiles ?? 10}
              onChange={(e) => set("marketRadiusMiles", e.target.value)}
            />
            <p className="mt-1 text-xs text-neutral-500">
              Shown on the storefront map and radius controls.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:pt-7">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!values.deliveryEnabled}
                onChange={(e) => set("deliveryEnabled", e.target.checked)}
              />
              Delivery enabled
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!values.pickupEnabled}
                onChange={(e) => set("pickupEnabled", e.target.checked)}
              />
              Pickup enabled
            </label>
          </div>
        </div>

        <hr className="border-neutral-200" />

        <h2 className="text-sm font-semibold">Distance-based delivery (optional)</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="sm:col-span-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!values.useDistanceCheck}
                onChange={(e) => set("useDistanceCheck", e.target.checked)}
              />
              Use distance check (geocodes the customer&apos;s address and rejects if outside the radius)
            </label>
            <p className="mt-1 text-xs text-neutral-500">
              Uses OpenStreetMap Nominatim — free, no API key required, but please keep delivery volume reasonable.
            </p>
          </div>
          <div>
            <label className="label">Store latitude</label>
            <input
              type="number"
              step="any"
              className="input"
              value={values.storeLat ?? ""}
              onChange={(e) => set("storeLat", e.target.value)}
              placeholder="36.8065"
            />
          </div>
          <div>
            <label className="label">Store longitude</label>
            <input
              type="number"
              step="any"
              className="input"
              value={values.storeLng ?? ""}
              onChange={(e) => set("storeLng", e.target.value)}
              placeholder="10.1815"
            />
          </div>
          <div>
            <label className="label">Delivery radius (km)</label>
            <input
              type="number"
              min="0"
              className="input"
              value={values.deliveryRadiusKm ?? 20}
              onChange={(e) => set("deliveryRadiusKm", e.target.value)}
            />
          </div>
        </div>

        <hr className="border-neutral-200" />

        <h2 className="text-sm font-semibold">Inventory</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Low-stock alert threshold</label>
            <input
              type="number"
              min="0"
              className="input"
              value={values.lowStockThreshold ?? 3}
              onChange={(e) => set("lowStockThreshold", e.target.value)}
            />
            <p className="mt-1 text-xs text-neutral-500">
              Products at or below this stock level appear in the dashboard low-stock list.
            </p>
          </div>
        </div>

        <hr className="border-neutral-200" />

        <h2 className="text-sm font-semibold">Theme &amp; branding</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Primary color</label>
            <div className="flex gap-2">
              <input
                type="color"
                className="h-10 w-14 rounded-lg border border-neutral-300"
                value={values.primaryColor || "#111111"}
                onChange={(e) => set("primaryColor", e.target.value)}
              />
              <input
                className="input"
                value={values.primaryColor || ""}
                placeholder="#111111"
                onChange={(e) => set("primaryColor", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="label">Accent color</label>
            <div className="flex gap-2">
              <input
                type="color"
                className="h-10 w-14 rounded-lg border border-neutral-300"
                value={values.accentColor || "#f59e0b"}
                onChange={(e) => set("accentColor", e.target.value)}
              />
              <input
                className="input"
                value={values.accentColor || ""}
                placeholder="#f59e0b"
                onChange={(e) => set("accentColor", e.target.value)}
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Logo URL</label>
            <input
              className="input"
              value={values.logoUrl || ""}
              onChange={(e) => set("logoUrl", e.target.value)}
              placeholder="https://…/logo.png"
            />
          </div>
          <div>
            <label className="label">Facebook URL</label>
            <input
              className="input"
              value={values.socialFacebook || ""}
              onChange={(e) => set("socialFacebook", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Instagram URL</label>
            <input
              className="input"
              value={values.socialInstagram || ""}
              onChange={(e) => set("socialInstagram", e.target.value)}
            />
          </div>
          <div>
            <label className="label">TikTok URL</label>
            <input
              className="input"
              value={values.socialTiktok || ""}
              onChange={(e) => set("socialTiktok", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Notification email (new orders)</label>
            <input
              type="email"
              className="input"
              value={values.notifyEmail || ""}
              onChange={(e) => set("notifyEmail", e.target.value)}
              placeholder="orders@yourshop.com"
            />
            <p className="mt-1 text-xs text-neutral-500">
              Requires SMTP_* env vars on the server. Leave empty to disable.
            </p>
          </div>
        </div>

        {error ? (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
        ) : null}

        <div className="flex items-center justify-between">
          <span className="text-xs text-neutral-500">
            {savedAt ? `Saved at ${savedAt.toLocaleTimeString()}` : ""}
          </span>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving…" : "Save settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
