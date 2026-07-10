import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, PackageCheck, Store, Truck } from "lucide-react";
import { api } from "../api/client.js";
import { useCart } from "../context/CartContext.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import { useCustomerAuth } from "../context/CustomerAuthContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { formatPrice } from "../lib/format.js";
import { deliveryCities } from "../data/tunisiaCities.js";
import CheckoutProgress from "../components/CheckoutProgress.jsx";

export default function Checkout() {
  const navigate = useNavigate();
  const { items, subtotal, clear } = useCart();
  const { settings } = useSettings();
  const { customer } = useCustomerAuth();
  const { t } = useI18n();

  const deliveryAvailable = settings?.deliveryEnabled !== false;
  const pickupAvailable = settings?.pickupEnabled !== false;
  const cityOptions = deliveryCities(settings);

  const [form, setForm] = useState({
    customerName: customer?.name || "",
    customerEmail: customer?.email || "",
    phone: customer?.phone || "",
    deliveryType: deliveryAvailable ? "delivery" : "pickup",
    address: customer?.address || "",
    city: customer?.city || "",
    notes: "",
  });

  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState(null);
  const [couponError, setCouponError] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (customer) {
      setForm((current) => ({
        ...current,
        customerName: current.customerName || customer.name || "",
        customerEmail: current.customerEmail || customer.email || "",
        phone: current.phone || customer.phone || "",
        address: current.address || customer.address || "",
        city: current.city || customer.city || "",
      }));
    }
  }, [customer]);

  useEffect(() => {
    if (!deliveryAvailable && form.deliveryType === "delivery") {
      setForm((current) => ({ ...current, deliveryType: "pickup" }));
    }
  }, [deliveryAvailable, form.deliveryType]);

  useEffect(() => {
    if (form.city && !cityOptions.includes(form.city)) {
      setForm((current) => ({ ...current, city: "" }));
    }
  }, [cityOptions, form.city]);

  const deliveryFee = useMemo(
    () => (form.deliveryType === "delivery" ? settings?.deliveryFee || 0 : 0),
    [form.deliveryType, settings],
  );

  const discount = coupon?.discount || 0;
  const total = Math.max(0, subtotal - discount + deliveryFee);

  if (items.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4 py-16">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-lg bg-stone-200">
            <PackageCheck className="h-8 w-8 text-stone-700" />
          </div>
          <h1 className="text-3xl font-bold text-stone-950">{t("checkout.empty_title")}</h1>
          <p className="mt-3 text-stone-600">{t("checkout.empty_text")}</p>
          <Link to="/products" className="btn-primary mt-8">
            {t("home.shop_now")}
          </Link>
        </div>
      </div>
    );
  }

  function set(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function applyCoupon() {
    setCouponError(null);
    if (!couponCode.trim()) {
      setCoupon(null);
      return;
    }
    setCouponLoading(true);
    try {
      const res = await api("/coupons/validate", {
        method: "POST",
        body: { code: couponCode.trim(), subtotal },
      });
      setCoupon(res);
    } catch (err) {
      setCoupon(null);
      setCouponError(err.message);
    } finally {
      setCouponLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        phone: form.phone.trim(),
        deliveryType: form.deliveryType,
        address: form.address.trim(),
        city: form.city.trim(),
        notes: form.notes.trim(),
        couponCode: coupon?.code || "",
        items: items.map((item) => ({
          productId: item.productId,
          size: item.size,
          color: item.color,
          qty: item.qty,
        })),
      };
      const order = await api("/orders", {
        method: "POST",
        body: payload,
        customerAuth: !!customer,
      });
      clear();
      navigate(`/order-success/${order.id}`, { state: { order, deliveryType: form.deliveryType } });
    } catch (err) {
      setError(err.message || "Could not place order");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 py-8">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-stone-950">{t("checkout.title")}</h1>
          <p className="mt-2 text-stone-600">{t("checkout.subtitle")}</p>
        </div>

        <div className="mb-6">
          <CheckoutProgress current="details" />
        </div>

        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1fr_400px]">
          <div className="space-y-5">
            {!customer ? (
              <div className="alert-info">
                {t("checkout.guest_notice")}{" "}
                <Link to="/login?next=/checkout" className="font-bold underline">
                  {t("nav.login")}
                </Link>
              </div>
            ) : null}

            <section className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-[#ead8c6] bg-[#fffaf2] p-4">
                <PackageCheck className="mb-3 h-6 w-6 text-[#c64c27]" />
                <h3 className="font-black text-stone-950">{t("checkout.reassurance_cash")}</h3>
                <p className="mt-1 text-xs font-semibold leading-5 text-stone-600">{t("checkout.cash_note")}</p>
              </div>
              <div className="rounded-lg border border-[#ead8c6] bg-[#fffaf2] p-4">
                <Truck className="mb-3 h-6 w-6 text-[#c64c27]" />
                <h3 className="font-black text-stone-950">{t("checkout.reassurance_delivery")}</h3>
                <p className="mt-1 text-xs font-semibold leading-5 text-stone-600">
                  {deliveryAvailable ? settings?.deliveryNotice || t("checkout.delivery_desc") : t("checkout.delivery_unavailable")}
                </p>
              </div>
              <div className="rounded-lg border border-[#ead8c6] bg-[#fffaf2] p-4">
                <Store className="mb-3 h-6 w-6 text-[#c64c27]" />
                <h3 className="font-black text-stone-950">{t("checkout.reassurance_pickup")}</h3>
                <p className="mt-1 text-xs font-semibold leading-5 text-stone-600">
                  {settings?.address || t("checkout.pickup_desc")}
                </p>
              </div>
            </section>

            <section className="card-elevated space-y-4 p-5">
              <h2 className="text-lg font-bold text-stone-950">{t("checkout.info")}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">{t("common.name")} *</label>
                  <input
                    required
                    className="input"
                    value={form.customerName}
                    onChange={(e) => set("customerName", e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">{t("common.phone")} *</label>
                  <input
                    required
                    className="input"
                    placeholder="+216 50 123 456"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label">{t("checkout.email_optional")}</label>
                <input
                  type="email"
                  className="input"
                  placeholder="client@example.com"
                  value={form.customerEmail}
                  onChange={(e) => set("customerEmail", e.target.value)}
                />
              </div>
            </section>

            <section className="card-elevated space-y-4 p-5">
              <h2 className="text-lg font-bold text-stone-950">{t("checkout.receive")}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label
                  className={
                    "flex cursor-pointer gap-3 rounded-lg border p-4 transition " +
                    (form.deliveryType === "delivery" ? "border-stone-950 bg-stone-50" : "border-stone-200 bg-white") +
                    (!deliveryAvailable ? " pointer-events-none opacity-50" : "")
                  }
                >
                  <input
                    type="radio"
                    name="deliveryType"
                    checked={form.deliveryType === "delivery"}
                    onChange={() => set("deliveryType", "delivery")}
                    disabled={!deliveryAvailable}
                    className="mt-1"
                  />
                  <Truck className="mt-0.5 h-5 w-5 text-amber-700" />
                  <span>
                    <span className="block font-bold text-stone-950">{t("checkout.delivery")}</span>
                    <span className="text-sm text-stone-600">
                      {t("checkout.delivery_desc")} - {formatPrice(settings?.deliveryFee || 0)}
                    </span>
                  </span>
                </label>

                <label
                  className={
                    "flex cursor-pointer gap-3 rounded-lg border p-4 transition " +
                    (form.deliveryType === "pickup" ? "border-stone-950 bg-stone-50" : "border-stone-200 bg-white") +
                    (!pickupAvailable ? " pointer-events-none opacity-50" : "")
                  }
                >
                  <input
                    type="radio"
                    name="deliveryType"
                    checked={form.deliveryType === "pickup"}
                    onChange={() => set("deliveryType", "pickup")}
                    disabled={!pickupAvailable}
                    className="mt-1"
                  />
                  <Store className="mt-0.5 h-5 w-5 text-amber-700" />
                  <span>
                    <span className="block font-bold text-stone-950">{t("checkout.pickup")}</span>
                    <span className="text-sm text-stone-600">{t("checkout.pickup_desc")}</span>
                  </span>
                </label>
              </div>
            </section>

            {form.deliveryType === "delivery" ? (
              <section className="card-elevated space-y-4 p-5">
                <h2 className="flex items-center gap-2 text-lg font-bold text-stone-950">
                  <MapPin className="h-5 w-5 text-amber-700" />
                  {t("checkout.address_title")}
                </h2>
                <div>
                  <label className="label">{t("checkout.street")} *</label>
                  <input
                    required
                    className="input"
                    value={form.address}
                    onChange={(e) => set("address", e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">{t("common.city")} *</label>
                  <select
                    required
                    className="input"
                    value={form.city}
                    onChange={(e) => set("city", e.target.value)}
                  >
                    <option value="">{t("checkout.city_select")}</option>
                    {cityOptions.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  {settings?.deliveryNotice ? (
                    <p className="mt-2 rounded-lg bg-stone-100 p-3 text-xs font-medium text-stone-600">
                      {settings.deliveryNotice}
                    </p>
                  ) : null}
                </div>
              </section>
            ) : null}

            <section className="card-elevated space-y-4 p-5">
              <h2 className="text-lg font-bold text-stone-950">{t("checkout.notes")}</h2>
              <textarea
                className="input"
                rows={3}
                placeholder={t("checkout.notes_placeholder")}
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
              />
            </section>

            {error ? <div className="alert-error">{error}</div> : null}
          </div>

          <aside className="lg:sticky lg:top-24 lg:h-fit">
            <div className="card-elevated space-y-5 p-6">
              <h2 className="text-lg font-bold text-stone-950">{t("checkout.summary")}</h2>

              <div className="max-h-64 space-y-3 overflow-y-auto">
                {items.map((item) => (
                  <div key={`${item.productId}-${item.size}-${item.color}`} className="flex justify-between gap-3 border-b border-stone-100 pb-3 text-sm">
                    <span className="line-clamp-2 text-stone-700">
                      {item.qty} x {item.name}
                      {item.size ? ` (${item.size})` : ""}
                      {item.color ? `, ${item.color}` : ""}
                    </span>
                    <span className="shrink-0 font-bold">{formatPrice(item.price * item.qty)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-stone-200 pt-4">
                <label className="label">{t("checkout.coupon")}</label>
                <div className="flex gap-2">
                  <input
                    className="input flex-1 uppercase"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    disabled={!!coupon}
                  />
                  {coupon ? (
                    <button
                      type="button"
                      className="btn-outline px-3"
                      onClick={() => {
                        setCoupon(null);
                        setCouponCode("");
                      }}
                    >
                      {t("common.clear")}
                    </button>
                  ) : (
                    <button type="button" className="btn-outline" disabled={couponLoading} onClick={applyCoupon}>
                      {couponLoading ? "..." : t("common.apply")}
                    </button>
                  )}
                </div>
                {couponError ? <div className="alert-error text-xs">{couponError}</div> : null}
                {coupon ? <div className="alert-success text-xs">{coupon.code}</div> : null}
              </div>

              <div className="space-y-3 border-t border-stone-200 pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-stone-600">{t("common.subtotal")}</span>
                  <span className="font-bold">{formatPrice(subtotal)}</span>
                </div>
                {discount > 0 ? (
                  <div className="flex justify-between rounded-lg bg-emerald-50 p-2 text-emerald-700">
                    <span>{t("common.discount")}</span>
                    <span className="font-bold">-{formatPrice(discount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span className="text-stone-600">{t("common.delivery")}</span>
                  <span className="font-bold">{formatPrice(deliveryFee)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-stone-200 pt-4">
                <span className="font-bold">{t("common.total")}</span>
                <span className="text-3xl font-bold">{formatPrice(total)}</span>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? t("checkout.placing") : t("checkout.place_order")}
              </button>

              <p className="rounded-lg bg-stone-100 p-3 text-center text-xs font-medium text-stone-600">
                {t("checkout.cash_note")}
              </p>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
