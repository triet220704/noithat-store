const USERS_KEY = "noithatstore_users";
const SESSION_KEY = "noithatstore_session";
const REVIEWS_KEY = "noithatstore_reviews";
const LOCAL_ORDERS_KEY = "noithatstore_local_orders";
const LOCAL_STORE_EVENT = "noithatstore:changed";

function emitChange(key) {
  window.dispatchEvent(new CustomEvent(LOCAL_STORE_EVENT, { detail: { key } }));
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }

    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  emitChange(key);
}

function sanitizeUser(user) {
  if (!user) {
    return null;
  }

  const { password, ...safeUser } = user;
  return safeUser;
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function subscribeLocalStore(callback) {
  window.addEventListener(LOCAL_STORE_EVENT, callback);
  return () => window.removeEventListener(LOCAL_STORE_EVENT, callback);
}

export function getUsers() {
  return readJson(USERS_KEY, []);
}

export function registerLocalUser(payload) {
  const users = getUsers();
  const email = normalizeEmail(payload.email);

  if (!email) {
    throw new Error("Email không hợp lệ");
  }

  if (users.some((user) => normalizeEmail(user.email) === email)) {
    throw new Error("Email đã được đăng ký");
  }

  const nextUser = {
    id: Date.now(),
    fullName: String(payload.fullName || "").trim(),
    email,
    phone: String(payload.phone || "").trim(),
    password: String(payload.password || ""),
    isBlocked: false,
    createdAt: new Date().toISOString()
  };

  writeJson(USERS_KEY, [nextUser, ...users]);
  writeJson(SESSION_KEY, { userId: nextUser.id });
  return sanitizeUser(nextUser);
}

export function loginLocalUser(email, password) {
  const normalizedEmail = normalizeEmail(email);
  const user = getUsers().find((item) => normalizeEmail(item.email) === normalizedEmail);

  if (!user || user.password !== String(password || "")) {
    throw new Error("Email hoặc mật khẩu không đúng");
  }

  if (user.isBlocked) {
    throw new Error("Tài khoản này đang bị khóa");
  }

  writeJson(SESSION_KEY, { userId: user.id });
  return sanitizeUser(user);
}

export function getCurrentSessionUser() {
  const session = readJson(SESSION_KEY, null);
  if (!session?.userId) {
    return null;
  }

  const user = getUsers().find((item) => item.id === session.userId);
  if (!user || user.isBlocked) {
    return null;
  }

  return sanitizeUser(user);
}

export function logoutLocalUser() {
  localStorage.removeItem(SESSION_KEY);
  emitChange(SESSION_KEY);
}

export function setUserBlocked(userId, isBlocked) {
  const users = getUsers().map((user) =>
    user.id === userId ? { ...user, isBlocked } : user
  );

  writeJson(USERS_KEY, users);

  const session = readJson(SESSION_KEY, null);
  if (isBlocked && session?.userId === userId) {
    logoutLocalUser();
  }
}

export function getReviews() {
  return readJson(REVIEWS_KEY, []);
}

export function getApprovedReviewsByProduct(productId) {
  return getReviews().filter(
    (review) => review.productId === productId && review.status === "approved"
  );
}

export function getReviewsByUser(userId) {
  return getReviews().filter((review) => review.userId === userId);
}

export function getProductRatingSummary(productId) {
  const reviews = getApprovedReviewsByProduct(productId);
  if (reviews.length === 0) {
    return { average: 0, count: 0 };
  }

  const total = reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0);
  return {
    average: total / reviews.length,
    count: reviews.length
  };
}

export function createProductReview(payload) {
  const review = {
    id: Date.now(),
    productId: payload.productId,
    userId: payload.userId,
    userName: String(payload.userName || "Khách hàng"),
    rating: Math.min(5, Math.max(1, Number(payload.rating || 5))),
    comment: String(payload.comment || "").trim(),
    status: "pending",
    createdAt: new Date().toISOString()
  };

  writeJson(REVIEWS_KEY, [review, ...getReviews()]);
  return review;
}

export function updateReviewStatus(reviewId, status) {
  const nextReviews = getReviews().map((review) =>
    review.id === reviewId ? { ...review, status } : review
  );
  writeJson(REVIEWS_KEY, nextReviews);
}

export function deleteReview(reviewId) {
  writeJson(
    REVIEWS_KEY,
    getReviews().filter((review) => review.id !== reviewId)
  );
}

export function getLocalOrders() {
  return readJson(LOCAL_ORDERS_KEY, []);
}

export function getOrdersByUser(userId) {
  return getLocalOrders().filter((order) => order.userId === userId);
}

export function addLocalOrder(order) {
  writeJson(LOCAL_ORDERS_KEY, [order, ...getLocalOrders()]);
}
