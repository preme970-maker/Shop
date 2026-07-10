import { CheckCircle2, MessageCircle, PackageCheck } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { formatPrice } from "../lib/format.js";
import { useSettings } from "../context/SettingsContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import CheckoutProgress from "../components/CheckoutProgress.jsx";

export default function OrderSuccess() {
  const { id } = useParams();
  const location = useLocation();
  const { settings } = useSettings();
  const { t } = useI18n();
  const order = location.state?.order;
  const deliveryType = location.state?.deliveryType;

  const whatsappDigits = settings?.whatsapp?.replace(/[^0-9]/g, "");
  const waMessage = encodeURIComponent(
    `Bonjour ${settings?.businessName || ""}, je viens de passer la commande #${id}. Merci de confirmer.`,
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4 py-8">
      <div className="w-full max-w-xl space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-12 w-12" />
          </div>
          <h1 className="text-4xl font-bold text-stone-950">{t("success.title")}</h1>
          <p className="mx-auto mt-3 max-w-md text-stone-600">{t("success.text")}</p>
        </div>

        <CheckoutProgress current="confirmation" />

        <div className="card-elevated p-6 text-center">
          <div className="text-sm font-medium uppercase text-stone-500">{t("success.order_id")}</div>
          <div className="mt-2 break-all font-mono text-2xl font-bold text-stone-950">#{id}</div>
          <p className="mt-3 border-t border-stone-200 pt-3 text-xs text-stone-600">{t("success.save_id")}</p>
        </div>

        {order ? (
          <div className="card-elevated space-y-4 p-6">
            <h2 className="flex items-center gap-2 font-bold text-stone-950">
              <PackageCheck className="h-5 w-5 text-amber-700" />
              {t("success.details")}
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-stone-600">{t("common.subtotal")}</span>
                <span className="font-medium">{formatPrice(order.subtotal)}</span>
              </div>
              {order.discount > 0 ? (
                <div className="flex justify-between rounded-lg bg-emerald-50 p-2 text-emerald-700">
                  <span>{t("common.discount")} {order.couponCode ? `(${order.couponCode})` : ""}</span>
                  <span className="font-bold">-{formatPrice(order.discount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between">
                <span className="text-stone-600">
                  {deliveryType === "delivery" ? t("common.delivery") : t("common.pickup")}
                </span>
                <span className="font-medium">{formatPrice(order.deliveryFee)}</span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-3">
                <span className="font-bold">{t("common.total")}</span>
                <span className="text-2xl font-bold">{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>
        ) : null}

        <div className="space-y-3">
          {whatsappDigits ? (
            <a
              href={`https://wa.me/${whatsappDigits}?text=${waMessage}`}
              target="_blank"
              rel="noreferrer"
              className="btn-primary w-full bg-green-700 hover:bg-green-800"
            >
              <MessageCircle className="h-5 w-5" />
              {t("success.notify_whatsapp")}
            </a>
          ) : null}
          <Link to="/products" className="btn-outline w-full">
            {t("common.continue_shopping")}
          </Link>
          <Link to="/account" className="btn-ghost w-full">
            {t("success.view_orders")}
          </Link>
        </div>

        <div className="card-elevated p-5">
          <h3 className="font-bold text-stone-950">{t("success.next_title")}</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-stone-700">
            <li>{t("success.next_1")}</li>
            <li>{t("success.next_2")}</li>
            <li>{t("success.next_3")}</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
