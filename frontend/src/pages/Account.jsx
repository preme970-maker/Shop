import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { LogOut, Package, Save, User } from "lucide-react";
import { api } from "../api/client.js";
import { useCustomerAuth } from "../context/CustomerAuthContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { formatPrice, ORDER_STATUS_COLORS, ORDER_STATUS_LABELS } from "../lib/format.js";
import { TUNISIA_CITIES } from "../data/tunisiaCities.js";

export default function Account() {
  const { customer, loading, logout, updateProfile } = useCustomerAuth();
  const { t } = useI18n();
  const [orders, setOrders] = useState([]);
  const [profile, setProfile] = useState({ name: "", phone: "", address: "", city: "" });
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (customer) {
      setProfile({
        name: customer.name || "",
        phone: customer.phone || "",
        address: customer.address || "",
        city: customer.city || "",
      });
      api("/customer/me/orders", { customerAuth: true }).then(setOrders).catch(() => {});
    }
  }, [customer]);

  if (loading) {
    return <div className="min-h-screen bg-stone-50 py-16 text-center text-sm text-stone-500">{t("common.loading")}</div>;
  }

  if (!customer) return <Navigate to="/login" replace />;

  async function saveProfile(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateProfile(profile);
      setSavedAt(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const memberDate = customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : "";

  return (
    <div className="min-h-screen bg-stone-50 py-8">
      <div className="mx-auto max-w-5xl px-4">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-stone-950">{t("account.title")}</h1>
            <p className="mt-2 text-stone-600">{t("account.subtitle")}</p>
          </div>
          <button type="button" onClick={logout} className="btn-outline px-4">
            <LogOut className="h-4 w-4" />
            {t("nav.logout")}
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
          <form onSubmit={saveProfile} className="card-elevated space-y-5 p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-stone-950">
              <User className="h-5 w-5 text-amber-700" />
              {t("account.profile")}
            </h2>

            <div className="rounded-lg border-l-4 border-amber-700 bg-stone-100 p-4">
              <div className="text-sm font-medium text-stone-700">{t("common.email")}</div>
              <div className="font-bold text-stone-950">{customer.email}</div>
              <p className="mt-1 text-xs text-stone-600">{t("account.email_locked")}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">{t("common.name")} *</label>
                <input
                  className="input"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="label">{t("common.phone")}</label>
                <input
                  className="input"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  placeholder="+216 50 123 456"
                />
              </div>
              <div>
                <label className="label">{t("common.city")}</label>
                <select
                  className="input"
                  value={profile.city}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                >
                  <option value="">{t("checkout.city_select")}</option>
                  {TUNISIA_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label">{t("common.address")}</label>
                <input
                  className="input"
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                />
              </div>
            </div>

            {error ? <div className="alert-error">{error}</div> : null}

            <div className="flex items-center justify-between border-t border-stone-200 pt-4">
              {savedAt ? (
                <span className="text-xs font-medium text-emerald-700">
                  {t("account.saved_at", { time: savedAt.toLocaleTimeString() })}
                </span>
              ) : (
                <span />
              )}
              <button type="submit" disabled={saving} className="btn-primary">
                <Save className="h-4 w-4" />
                {saving ? t("common.loading") : t("account.save_changes")}
              </button>
            </div>
          </form>

          <aside className="space-y-4">
            <div className="card-elevated p-5">
              <div className="text-sm text-stone-600">
                {memberDate ? t("account.member_since", { date: memberDate }) : customer.email}
              </div>
            </div>
            <div className="card-elevated p-5">
              <h3 className="font-bold text-stone-950">{t("account.stats")}</h3>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm text-stone-600">{t("account.orders")}</span>
                <span className="text-3xl font-bold">{orders.length}</span>
              </div>
            </div>
          </aside>
        </div>

        <section className="mt-8">
          <h2 className="mb-5 flex items-center gap-2 text-2xl font-bold text-stone-950">
            <Package className="h-6 w-6 text-amber-700" />
            {t("account.orders")}
          </h2>
          {orders.length === 0 ? (
            <div className="card-elevated p-8 text-center">
              <p className="text-stone-600">{t("account.no_orders")}</p>
              <Link to="/products" className="btn-primary mt-5">
                {t("home.shop_now")}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <Link
                  key={order._id}
                  to={`/order-success/${order._id}`}
                  className="card-elevated block p-5 hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-mono text-xs text-stone-500">#{order._id.slice(-8).toUpperCase()}</div>
                      <div className="mt-1 text-sm text-stone-700">
                        {new Date(order.createdAt).toLocaleDateString()} - {order.items.length} {t("common.items")}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`badge ${ORDER_STATUS_COLORS[order.status] || ""}`}>
                        {ORDER_STATUS_LABELS[order.status] || order.status}
                      </span>
                      <span className="text-xl font-bold">{formatPrice(order.total)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
