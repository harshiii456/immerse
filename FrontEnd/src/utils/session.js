const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

const COOKIE_NAMES = {
  consent: "immerse_cookie_consent",
  token: "immerse_auth_token",
  isLoggedIn: "immerse_is_logged_in",
  userId: "immerse_user_id",
  userName: "immerse_user_name",
  userEmail: "immerse_user_email",
};

const LEGACY_STORAGE_KEYS = {
  token: "token",
  isLoggedIn: "isLoggedIn",
  userId: "userId",
  userName: "userName",
  userEmail: "userEmail",
};

function getCookie(name) {
  if (typeof document === "undefined") return "";

  const prefix = `${name}=`;
  const cookies = document.cookie ? document.cookie.split("; ") : [];
  const match = cookies.find((cookie) => cookie.startsWith(prefix));
  if (!match) return "";

  return decodeURIComponent(match.slice(prefix.length));
}

function setCookie(name, value, maxAge = COOKIE_MAX_AGE) {
  if (typeof document === "undefined") return;

  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function deleteCookie(name) {
  if (typeof document === "undefined") return;

  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

function getLegacyValue(key) {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(key) || "";
}

function getSessionValue(cookieName, legacyKey) {
  return getCookie(cookieName) || getLegacyValue(legacyKey);
}

export function hasCookieConsent() {
  return getCookie(COOKIE_NAMES.consent) === "accepted";
}

export function requestCookieConsent() {
  if (typeof window === "undefined") return false;

  return window.confirm(
    "Immerse uses required cookies to keep you signed in and remember your session. Accept these cookies to continue?"
  );
}

export function saveCookieConsent() {
  setCookie(COOKIE_NAMES.consent, "accepted");
}

export function persistSession({ token, userId, userName, userEmail }) {
  setCookie(COOKIE_NAMES.token, token);
  setCookie(COOKIE_NAMES.isLoggedIn, "true");
  setCookie(COOKIE_NAMES.userId, userId);
  setCookie(COOKIE_NAMES.userName, userName);
  setCookie(COOKIE_NAMES.userEmail, userEmail);
}

export function clearSession() {
  Object.values(COOKIE_NAMES).forEach(deleteCookie);

  if (typeof window !== "undefined") {
    Object.values(LEGACY_STORAGE_KEYS).forEach((key) => window.localStorage.removeItem(key));
  }
}

export function getAuthToken() {
  return getSessionValue(COOKIE_NAMES.token, LEGACY_STORAGE_KEYS.token);
}

export function isAuthenticated() {
  const isLoggedIn = getSessionValue(COOKIE_NAMES.isLoggedIn, LEGACY_STORAGE_KEYS.isLoggedIn);
  return isLoggedIn === "true" && Boolean(getAuthToken());
}

export function getCurrentUserId() {
  return getSessionValue(COOKIE_NAMES.userId, LEGACY_STORAGE_KEYS.userId);
}

export function getCurrentUserName() {
  return getSessionValue(COOKIE_NAMES.userName, LEGACY_STORAGE_KEYS.userName);
}

export function getCurrentUserEmail() {
  return getSessionValue(COOKIE_NAMES.userEmail, LEGACY_STORAGE_KEYS.userEmail);
}
