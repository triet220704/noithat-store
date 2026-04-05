import { fetchJson } from "./apiClient";

export function getUsers() {
  return fetchJson("/users");
}

export function setUserBlocked(userId, isBlocked) {
  return fetchJson(`/users/${userId}/blocked`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isBlocked })
  });
}

export function setUserRole(userId, role) {
  return fetchJson(`/users/${userId}/role`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role })
  });
}
