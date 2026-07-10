import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../api/client.js";

const SettingsContext = createContext(null);

function hexToRgb(hex) {
  if (!hex) return null;
  const cleaned = hex.replace("#", "");
  if (cleaned.length !== 3 && cleaned.length !== 6) return null;
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return null;
  return `${(num >> 16) & 255} ${(num >> 8) & 255} ${num & 255}`;
}

function applyTheme(settings) {
  if (!settings) return;
  const root = document.documentElement;
  const primary = hexToRgb(settings.primaryColor);
  const accent = hexToRgb(settings.accentColor);
  if (primary) root.style.setProperty("--color-ink", primary);
  if (accent) root.style.setProperty("--color-accent", accent);
  if (settings.businessName) {
    document.title = settings.businessName;
  }
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api("/settings");
      setSettings(data);
      applyTheme(data);
    } catch {
      setError("We could not load store settings. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <SettingsContext.Provider value={{ settings, loading, error, refresh, setSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
