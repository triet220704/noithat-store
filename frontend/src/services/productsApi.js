import { fetchJson } from "./apiClient";

export function getProducts() {
  return fetchJson("/products");
}

export function getProductById(id) {
  return fetchJson(`/products/${id}`);
}

export function createProduct(product) {
  return fetchJson("/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(product)
  });
}

export function updateProduct(id, product) {
  return fetchJson(`/products/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...product, id })
  });
}

export function deleteProduct(id) {
  return fetchJson(`/products/${id}`, { method: "DELETE" });
}

export function uploadProductImage(file) {
  const formData = new FormData();
  formData.append("file", file);

  return fetchJson("/products/upload-image", {
    method: "POST",
    body: formData
  });
}

export function adjustProductStock(id, payload) {
  return fetchJson(`/products/${id}/stock-adjust`, {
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

  return fetchJson(`/products/inventory-transactions?${query.toString()}`);
}

export function getCategories() {
  return fetchJson("/categories");
}

export function getCategoryById(id) {
  return fetchJson(`/categories/${id}`);
}

export function createCategory(category) {
  return fetchJson("/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(category)
  });
}

export function updateCategory(id, category) {
  return fetchJson(`/categories/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...category, id })
  });
}

export function deleteCategory(id) {
  return fetchJson(`/categories/${id}`, { method: "DELETE" });
}
