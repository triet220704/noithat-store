import { getAccessToken } from "./authSession";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5086/api";

export async function fetchJson(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const accessToken = getAccessToken();
  if (accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new Error(payload?.message || payload?.title || `Lỗi API: ${response.status}`);
  }

  // No payload for responses like HTTP 204 (common for DELETE).
  if (response.status === 204) {
    return null;
  }

  return payload;
}
