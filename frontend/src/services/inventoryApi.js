import { fetchJson } from "./apiClient";

export function getInventoryOverview(lowStockThreshold = 5) {
  return fetchJson(`/inventory/overview?lowStockThreshold=${lowStockThreshold}`);
}

export function getInventoryProductStatus() {
  return fetchJson("/inventory/product-status");
}

export function getInventoryAlerts(lowStockThreshold = 5) {
  return fetchJson(`/inventory/alerts?lowStockThreshold=${lowStockThreshold}`);
}

export function adjustInventory(payload) {
  return fetchJson("/inventory/adjust", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function getInventoryTransactions({ productId, limit = 50 } = {}) {
  const query = new URLSearchParams();
  if (typeof productId === "number") {
    query.set("productId", String(productId));
  }
  query.set("limit", String(limit));
  return fetchJson(`/inventory/transactions?${query.toString()}`);
}

export function getSuppliers() {
  return fetchJson("/inventory/suppliers");
}

export function createSupplier(payload) {
  return fetchJson("/inventory/suppliers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function updateSupplier(id, payload) {
  return fetchJson(`/inventory/suppliers/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, id })
  });
}

export function deleteSupplier(id) {
  return fetchJson(`/inventory/suppliers/${id}`, { method: "DELETE" });
}

export function getReceipts() {
  return fetchJson("/inventory/receipts");
}

export function getReceiptItems(receiptId) {
  return fetchJson(`/inventory/receipts/${receiptId}/items`);
}

export function createReceipt(payload) {
  return fetchJson("/inventory/receipts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function confirmReceipt(receiptId) {
  return fetchJson(`/inventory/receipts/${receiptId}/confirm`, {
    method: "POST"
  });
}

export function getVariants(productId) {
  const suffix = typeof productId === "number" ? `?productId=${productId}` : "";
  return fetchJson(`/inventory/variants${suffix}`);
}

export function createVariant(payload) {
  return fetchJson("/inventory/variants", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function updateVariant(id, payload) {
  return fetchJson(`/inventory/variants/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, id })
  });
}

export function deleteVariant(id) {
  return fetchJson(`/inventory/variants/${id}`, { method: "DELETE" });
}
