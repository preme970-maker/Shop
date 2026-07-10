import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { useCustomerAuth } from "../context/CustomerAuthContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";

export default function Login() {
  const { login } = useCustomerAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      const next = new URLSearchParams(location.search).get("next") || "/account";
      navigate(next, { replace: true });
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
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-lg bg-stone-950 text-white">
            <LogIn className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold text-stone-950">{t("auth.sign_in_title")}</h1>
          <p className="mt-2 text-stone-600">{t("auth.sign_in_subtitle")}</p>
        </div>

        <form onSubmit={onSubmit} className="card-elevated space-y-5 p-6">
          <div>
            <label className="label">{t("common.email")}</label>
            <input
              type="email"
              className="input"
              placeholder="client@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label">{t("common.password")}</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error ? <div className="alert-error">{error}</div> : null}

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? t("auth.signing_in") : t("auth.sign_in")}
          </button>

          <div className="border-t border-stone-200 pt-5 text-center text-sm">
            <span className="text-stone-600">{t("auth.no_account")} </span>
            <Link to="/register" className="font-bold text-stone-950 hover:underline">
              {t("auth.create_account")}
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
