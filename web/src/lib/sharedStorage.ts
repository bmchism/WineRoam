// Shared storage for SSO across roamthrough.com subdomains
// Stores auth tokens in domain-scoped cookie so all apps can access them

const COOKIE_NAME = "roamthrough_auth";
const COOKIE_DOMAIN = ".roamthrough.com";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60; // 7 days

export function setSharedToken(token: string) {
  // For cross-subdomain cookies: must use samesite=none; secure and explicit domain
  const cookieString = `${COOKIE_NAME}=${encodeURIComponent(token)}; domain=${COOKIE_DOMAIN}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=None; Secure`;
  document.cookie = cookieString;
  console.log("Set shared token cookie:", cookieString.split("=")[0]);
}

export function getSharedToken(): string | null {
  const cookies = document.cookie;
  console.log("Available cookies:", cookies);
  const match = cookies.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
  const token = match ? decodeURIComponent(match[1]) : null;
  if (token) console.log("Found shared token in cookie");
  return token;
}

export function clearSharedToken() {
  document.cookie = `${COOKIE_NAME}=; domain=${COOKIE_DOMAIN}; path=/; max-age=0; SameSite=None; Secure`;
  console.log("Cleared shared token cookie");
}
