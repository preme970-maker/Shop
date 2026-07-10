import { Link } from "react-router-dom";
import { useI18n } from "../context/I18nContext.jsx";

export default function NotFound() {
  const { t } = useI18n();

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-3xl font-bold text-stone-950">{t("not_found.title")}</h1>
      <p className="mt-2 text-stone-600">{t("not_found.text")}</p>
      <Link to="/" className="btn-primary mt-6 inline-flex">
        {t("not_found.home")}
      </Link>
    </div>
  );
}
