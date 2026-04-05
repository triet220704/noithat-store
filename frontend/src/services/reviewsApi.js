import { fetchJson } from "./apiClient";

export function getProductReviews(productId) {
  return fetchJson(`/reviews/product/${productId}`);
}

export function getMyReviews() {
  return fetchJson("/reviews/me");
}

export function getReviews() {
  return fetchJson("/reviews");
}

export function createReview(payload) {
  return fetchJson("/reviews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function updateReviewStatus(reviewId, status) {
  return fetchJson(`/reviews/${reviewId}/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  });
}

export function deleteReview(reviewId) {
  return fetchJson(`/reviews/${reviewId}`, {
    method: "DELETE"
  });
}
