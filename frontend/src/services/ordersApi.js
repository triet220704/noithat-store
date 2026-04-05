import { fetchJson } from "./apiClient";

export function previewCart(items) {
  return fetchJson("/orders/cart/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items })
  });
}

export function checkoutOrder(payload) {
  return fetchJson("/orders/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function getOrders() {
  return fetchJson("/orders");
}

export function getMyOrders() {
  return fetchJson("/orders/me");
}

export function getOrderDetail(orderId, phone) {
  const query = phone ? `?phone=${encodeURIComponent(phone)}` : "";
  return fetchJson(`/orders/${orderId}${query}`);
}

export function getOrderTracking(orderId, phone) {
  const query = phone ? `?phone=${encodeURIComponent(phone)}` : "";
  return fetchJson(`/orders/${orderId}/tracking${query}`);
}

export function updateOrderStatus(orderId, status) {
  return fetchJson(`/orders/${orderId}/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  });
}

export function cancelOrder(orderId) {
  return fetchJson(`/orders/${orderId}/cancel`, {
    method: "POST"
  });
}
