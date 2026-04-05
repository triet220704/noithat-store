import { fetchJson } from "./apiClient";

const responseCache = new Map();
const inFlightRequests = new Map();
const RESPONSE_CACHE_TTL_MS = 45 * 1000;

const RETRYABLE_PATTERNS = [
  "429",
  "503",
  "quota",
  "rate",
  "too many",
  "unavailable",
  "overloaded",
  "timeout",
  "network"
];

function isRetryableError(error) {
  const message = String(error?.message || "").toLowerCase();
  return RETRYABLE_PATTERNS.some((pattern) => message.includes(pattern));
}

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function buildRequestKey(payload) {
  const message = String(payload?.message || "").trim().toLowerCase();
  const history = (payload?.history || [])
    .slice(-2)
    .map((item) => `${item?.role || "user"}:${String(item?.text || "").trim().toLowerCase()}`)
    .join("|");
  return `${message}|${history}`;
}

export async function getGeminiAdvice(payload) {
  const key = buildRequestKey(payload);
  const now = Date.now();

  const cached = responseCache.get(key);
  if (cached && cached.expireAt > now) {
    return cached.value;
  }

  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const requestPromise = (async () => {
  const delays = [700, 1400];
  let lastError;

  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      const response = await fetchJson("/chat/advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      responseCache.set(key, {
        value: response,
        expireAt: Date.now() + RESPONSE_CACHE_TTL_MS
      });
      return response;
    } catch (error) {
      lastError = error;
      if (attempt === delays.length || !isRetryableError(error)) {
        break;
      }
      await wait(delays[attempt]);
    }
  }

  throw new Error(lastError?.message || "Dịch vụ tư vấn đang quá tải, vui lòng thử lại sau.");
  })();

  inFlightRequests.set(key, requestPromise);
  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(key);
  }
}