import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { LANGUAGES, TRANSLATIONS } from "../i18n/translations.js";

const I18nContext = createContext(null);
const STORAGE_KEY = "lang_v1";

function detectInitial() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && LANGUAGES.some((l) => l.code === stored)) return stored;
  const nav = (navigator.language || "en").slice(0, 2);
  if (nav === "ar") return "ar";
  return "fr";
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => detectInitial());

  const setLang = useCallback((code) => {
    setLangState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const meta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
    document.documentElement.setAttribute("lang", meta.code);
    document.documentElement.setAttribute("dir", meta.dir);
  }, [lang]);

  const t = useCallback(
    (key, params = {}) => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      const template = dict[key] || TRANSLATIONS.fr[key] || TRANSLATIONS.en[key] || key;
      return Object.entries(params).reduce(
        (text, [name, value]) => text.replaceAll(`{{${name}}}`, String(value)),
        template,
      );
    },
    [lang],
  );

  const value = useMemo(
    () => ({ lang, setLang, t, languages: LANGUAGES }),
    [lang, setLang, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
