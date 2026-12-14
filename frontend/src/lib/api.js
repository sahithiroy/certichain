// Small client for the CertiChain backend. In development Vite proxies /api to the backend,
// so the base URL is empty; set VITE_API_URL when the API is hosted elsewhere.
const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const TOKEN_KEY = "cc_token";

// sessionStorage: the login lasts for this browser tab only
let token = sessionStorage.getItem(TOKEN_KEY);
let onUnauthorized = () => {};

export function setToken(t) {
  token = t;
  if (t) sessionStorage.setItem(TOKEN_KEY, t);
  else sessionStorage.removeItem(TOKEN_KEY);
}
export const hasToken = () => !!token;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Calls the API. Pass `json` for a JSON body or `form` (FormData) for uploads. */
export async function api(path, { method = "GET", json, form, blob = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let body;
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  } else if (form) {
    body = form;
  }
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body });
  } catch {
    throw new ApiError(0, "Cannot reach the CertiChain server. Please check that the backend is running.");
  }
  if (res.status === 401 && token) onUnauthorized();
  if (!res.ok) {
    let data = {};
    try { data = await res.json(); } catch { /* not JSON */ }
    if (res.status === 429) data.error = "Too many requests. Please wait a few minutes and try again.";
    throw new ApiError(res.status, data.error || `Request failed (${res.status})`, data.details);
  }
  if (blob) return res.blob();
  return (res.headers.get("content-type") || "").includes("json") ? res.json() : res.text();
}

/** Fetches a protected file and opens it in a new tab. */
export async function openFile(path) {
  const tab = window.open("", "_blank"); // open now so pop-up blockers allow it
  try {
    const url = URL.createObjectURL(await api(path, { blob: true }));
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    tab?.close();
    throw err;
  }
}

/** Fetches a protected file and saves it with the given name. */
export async function downloadFile(path, filename) {
  const url = URL.createObjectURL(await api(path, { blob: true }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
