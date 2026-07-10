import test from "node:test";
import assert from "node:assert/strict";
import { setCacheHeaders } from "../src/middleware/cache.js";
import { haversineKm } from "../src/utils/geo.js";
import { clampInteger, escapeRegex, isSafeHttpUrl, isWeakSecret } from "../src/utils/security.js";
import { slugify } from "../src/utils/slug.js";

test("slugify creates stable URL slugs", () => {
  assert.equal(slugify("  Local Shop -- Summer!  "), "local-shop-summer");
});

test("security helpers reject weak secrets and constrain integers", () => {
  assert.equal(isWeakSecret("secret"), true);
  assert.equal(isWeakSecret("a".repeat(32)), false);
  assert.equal(clampInteger("250", { min: 1, max: 100, fallback: 10 }), 100);
  assert.equal(clampInteger("invalid", { min: 1, max: 100, fallback: 10 }), 10);
  assert.equal(escapeRegex("a+b?"), "a\\+b\\?");
  assert.equal(isSafeHttpUrl("https://cdn.example.com/image.webp"), true);
  assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
  assert.equal(isSafeHttpUrl("//evil.example.com", { allowRelative: true }), false);
  assert.equal(isSafeHttpUrl("/uploads/image.webp", { allowRelative: true }), true);
});

test("haversineKm returns zero for identical coordinates", () => {
  assert.equal(haversineKm({ lat: 36.8065, lng: 10.1815 }, { lat: 36.8065, lng: 10.1815 }), 0);
});

test("cache middleware never marks authenticated responses public", () => {
  const headers = {};
  const res = {
    set(name, value) { headers[name] = value; },
    vary(value) { headers.Vary = value; },
  };
  let continued = false;
  setCacheHeaders(600)(
    { method: "GET", headers: { authorization: "Bearer token" } },
    res,
    () => { continued = true; },
  );
  assert.equal(headers["Cache-Control"], "private, no-cache, no-store, must-revalidate");
  assert.equal(continued, true);
});

test("cache middleware allows caching anonymous reads", () => {
  const headers = {};
  const res = {
    set(name, value) { headers[name] = value; },
    vary(value) { headers.Vary = value; },
  };
  setCacheHeaders(600)({ method: "GET", headers: {} }, res, () => {});
  assert.equal(headers["Cache-Control"], "public, max-age=600");
});
