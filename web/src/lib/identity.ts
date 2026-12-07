// Lightweight, account-free identity: a display name and an email. The email is
// only a lookup key so a returning visitor can bring up their past tastings.
// It is not verified and nothing else personal is collected or stored.

const KEY = "roam.identity";

export interface Identity {
  email: string;
  name: string;
}

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
export const isEmail = (s: string) => s.length <= 254 && EMAIL_RE.test(s.trim());
export const normEmail = (s: string) => s.trim().toLowerCase();

export function getIdentity(): Identity | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Identity;
    return v && isEmail(v.email) ? { email: normEmail(v.email), name: (v.name || "").slice(0, 40) } : null;
  } catch {
    return null;
  }
}

export function setIdentity(i: Identity): Identity {
  const clean = { email: normEmail(i.email), name: i.name.trim().slice(0, 40) };
  localStorage.setItem(KEY, JSON.stringify(clean));
  window.dispatchEvent(new Event("roam-identity"));
  return clean;
}

export function clearIdentity(): void {
  localStorage.removeItem(KEY);
  localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event("roam-identity"));
}

// A 12h token proves the visitor controls the email (they typed a code we
// emailed). It unlocks viewing/deleting that email's history on this device.
const TOKEN_KEY = "roam.emailToken";
const TOKEN_CLIENT_TTL_MS = 11 * 60 * 60 * 1000;

export function getEmailToken(email: string): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(TOKEN_KEY) || "null") as { email: string; token: string; at: number } | null;
    if (!v || v.email !== normEmail(email) || Date.now() - v.at > TOKEN_CLIENT_TTL_MS) return null;
    return v.token;
  } catch {
    return null;
  }
}

export function setEmailToken(email: string, token: string): void {
  localStorage.setItem(TOKEN_KEY, JSON.stringify({ email: normEmail(email), token, at: Date.now() }));
}

export function clearEmailToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}
