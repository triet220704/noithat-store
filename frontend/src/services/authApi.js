import { fetchJson } from "./apiClient";
import { clearStoredAuth, storeAuth } from "./authSession";

export async function registerUser(payload) {
  const response = await fetchJson("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  storeAuth(response);
  return response;
}

export async function loginUser(payload) {
  const response = await fetchJson("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  storeAuth(response);
  return response;
}

export function forgotPassword(payload) {
  return fetchJson("/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function changePassword(payload) {
  return fetchJson("/auth/change-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function logoutUser() {
  clearStoredAuth();
}

export function getCurrentUser() {
  return fetchJson("/auth/me");
}

export function updateMyProfile(payload) {
  return fetchJson("/auth/me", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}
