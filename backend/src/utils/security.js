export const JWT_ISSUER = "local-clothing-shop";
export const JWT_ALGORITHM = "HS256";

const WEAK_SECRET_VALUES = new Set([
  "replace-me-with-a-long-random-string",
  "dev-only-insecure-secret",
  "change-me",
  "changeme",
  "secret",
  "password",
]);

export function isWeakSecret(value) {
  const secret = String(value || "").trim();
  return secret.length < 32 || WEAK_SECRET_VALUES.has(secret.toLowerCase());
}

export function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function clampInteger(value, { min = 1, max = 100, fallback = min } = {}) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function isSafeHttpUrl(value, { allowRelative = false } = {}) {
  const url = String(value || "").trim();
  if (allowRelative && url.startsWith("/") && !url.startsWith("//")) return true;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}
