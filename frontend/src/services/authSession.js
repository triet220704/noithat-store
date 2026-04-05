const AUTH_STORAGE_KEY = "noithatstore_auth";

export function getStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getAccessToken() {
  return getStoredAuth()?.accessToken ?? null;
}

export function getStoredUser() {
  return getStoredAuth()?.user ?? null;
}

export function storeAuth(auth) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
}

export function updateStoredUser(user) {
  const auth = getStoredAuth();
  if (!auth?.accessToken) {
    return;
  }

  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      ...auth,
      user
    })
  );
}

export function clearStoredAuth() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}
