import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { useCustomerAuth } from "../context/CustomerAuthContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";

export default function Register() {
  const { register } = useCustomerAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function set(k, v) {
    setForm((current) => ({ ...current, [k]: v }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register(form);
      navigate("/account", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-lg bg-amber-700 text-white">
            <UserPlus className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold text-stone-950">{t("auth.register_title")}</h1>
          <p className="mt-2 text-stone-600">{t("auth.register_subtitle")}</p>
        </div>

        <form onSubmit={onSubmit} className="card-elevated space-y-5 p-6">
          <div>
            <label className="label">{t("common.name")}</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label">{t("common.email")}</label>
            <input
              type="email"
              className="input"
              placeholder="client@example.com"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label">{t("common.phone")}</label>
            <input
              className="input"
              placeholder="+216 50 123 456"
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
          </div>

          <div>
            <label className="label">{t("common.password")}</label>
            <input
              type="password"
              className="input"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              minLength={12}
              maxLength={72}
              required
            />
            <p className="mt-2 text-xs font-medium text-stone-500">{t("auth.password_help")}</p>
          </div>

          {error ? <div className="alert-error">{error}</div> : null}

          <button type="submit" disabled={submitting} className="btn-secondary w-full">
            {submitting ? t("auth.creating") : t("auth.create_account")}
          </button>

          <div className="border-t border-stone-200 pt-5 text-center text-sm">
            <span className="text-stone-600">{t("auth.have_account")} </span>
            <Link to="/login" className="font-bold text-stone-950 hover:underline">
              {t("auth.sign_in")}
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
