const API_BASE = import.meta.env.VITE_API_BASE || "/api";
const DEFAULT_TIMEOUT_MS = 15_000;

function getAdminToken() {
  return localStorage.getItem("admin_token");
}

function getCustomerToken() {
  return localStorage.getItem("customer_token");
}

class APIError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
    this.name = "APIError";
  }
}

async function readResponseBody(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new APIError("The server returned an invalid response.", res.status, null);
  }
}

function createTimeoutSignal(timeoutMs, externalSignal) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const abort = () => controller.abort();
  externalSignal?.addEventListener("abort", abort, { once: true });
  if (externalSignal?.aborted) abort();
  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timeout);
      externalSignal?.removeEventListener("abort", abort);
    },
  };
}

export async function api(
  path,
  { method = "GET", body, auth = false, customerAuth = false, headers = {}, signal, timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  const request = createTimeoutSignal(timeoutMs, signal);
  try {
    const finalHeaders = { ...headers };
    if (body !== undefined) finalHeaders["Content-Type"] = "application/json";
    if (auth) {
      const token = getAdminToken();
      if (token) finalHeaders.Authorization = `Bearer ${token}`;
    } else if (customerAuth) {
      const token = getCustomerToken();
      if (token) finalHeaders.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: request.signal,
    });

    const data = await readResponseBody(res);

    if (!res.ok) {
      // Handle specific error cases
      if (res.status === 401) {
        // Unauthorized - clear tokens
        if (auth) localStorage.removeItem("admin_token");
        if (customerAuth) localStorage.removeItem("customer_token");
        throw new APIError(
          "Session expired. Please log in again.",
          res.status,
          data
        );
      }
      if (res.status === 429) {
        throw new APIError(
          "Too many requests. Please wait a moment and try again.",
          res.status,
          data
        );
      }
      if (res.status >= 500) {
        throw new APIError(
          "Server error. Please try again later.",
          res.status,
          data
        );
      }
      throw new APIError(
        (data && data.error) || `Request failed: ${res.status}`,
        res.status,
        data
      );
    }

    return data;
  } catch (error) {
    // If it's already an APIError, rethrow it
    if (error instanceof APIError) {
      throw error;
    }
    // Do not surface transport or parsing details to customers.
    throw new APIError(
      error.name === "AbortError"
        ? "The request took too long. Please try again."
        : "We could not reach the server. Please check your connection and try again.",
      null,
      null
    );
  } finally {
    request.cleanup();
  }
}

export async function uploadImage(file) {
  const request = createTimeoutSignal(30_000);
  try {
    const token = getAdminToken();
    const fd = new FormData();
    fd.append("image", file);
    const res = await fetch(`${API_BASE}/uploads`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
      signal: request.signal,
    });
    const data = await readResponseBody(res);
    if (!res.ok) {
      throw new APIError(
        (data && data.error) || `Upload failed: ${res.status}`,
        res.status,
        data
      );
    }
    return data;
  } catch (error) {
    if (error instanceof APIError) {
      throw error;
    }
    throw new APIError(
      error.name === "AbortError" ? "The upload took too long. Please try again." : "Upload failed. Please try again.",
      null,
      null
    );
  } finally {
    request.cleanup();
  }
}
