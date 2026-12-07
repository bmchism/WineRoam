import { randomInt, randomBytes, createHash, timingSafeEqual } from "node:crypto";

// Emailed one-time codes that unlock a visitor's own tasting history.
// Pure logic with an injected store so it can be unit tested without AWS.
//  - request: max 3 codes per address per hour (and a per-IP cap), code valid 10 min
//  - verify:  max 5 wrong tries per code, returns a 12h opaque session token
//  - check:   token must match the email it was issued for

export const CODE_TTL_SEC = 10 * 60;
export const TOKEN_TTL_SEC = 12 * 60 * 60;
export const MAX_CODES_PER_EMAIL_HOUR = 3;
export const MAX_CODES_PER_IP_HOUR = 10;
export const MAX_ATTEMPTS = 5;

export interface CodeItem { codeHash: string; attempts: number; expiresAt: number }
export interface TokenItem { email: string; expiresAt: number }

export interface CodeStore {
  now(): number; // epoch seconds
  getCode(emailKey: string): Promise<CodeItem | undefined>;
  putCode(emailKey: string, item: CodeItem): Promise<void>;
  delCode(emailKey: string): Promise<void>;
  getToken(tokenHash: string): Promise<TokenItem | undefined>;
  putToken(tokenHash: string, item: TokenItem): Promise<void>;
  // Atomically count one use of `bucket` (e.g. "email:<hash>:<hour>"); false when over `max`.
  hit(bucket: string, max: number, ttlSec: number): Promise<boolean>;
  send(to: string, code: string): Promise<boolean>;
}

export class RateLimited extends Error {
  constructor() { super("Too many codes requested. Try again in an hour."); }
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const hour = (now: number) => Math.floor(now / 3600);

export async function requestCode(store: CodeStore, email: string, ip: string | undefined): Promise<void> {
  const now = store.now();
  const h = hour(now);
  const eKey = sha(email);
  if (!(await store.hit(`email:${eKey}:${h}`, MAX_CODES_PER_EMAIL_HOUR, 3600 * 2))) throw new RateLimited();
  if (ip && !(await store.hit(`ip:${sha(ip)}:${h}`, MAX_CODES_PER_IP_HOUR, 3600 * 2))) throw new RateLimited();
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await store.putCode(eKey, { codeHash: sha(`${eKey}:${code}`), attempts: 0, expiresAt: now + CODE_TTL_SEC });
  const ok = await store.send(email, code);
  if (!ok) { await store.delCode(eKey); throw new Error("Could not send the code. Try again shortly."); }
}

export async function verifyCode(store: CodeStore, email: string, code: string): Promise<string> {
  const now = store.now();
  const eKey = sha(email);
  const item = await store.getCode(eKey);
  const bad = new Error("That code is wrong or has expired. Request a new one.");
  if (!item || item.expiresAt <= now) throw bad;
  if (item.attempts >= MAX_ATTEMPTS) { await store.delCode(eKey); throw bad; }
  const given = Buffer.from(sha(`${eKey}:${String(code).trim()}`));
  const want = Buffer.from(item.codeHash);
  if (given.length !== want.length || !timingSafeEqual(given, want)) {
    await store.putCode(eKey, { ...item, attempts: item.attempts + 1 });
    throw bad;
  }
  await store.delCode(eKey); // one use
  const token = randomBytes(32).toString("base64url");
  await store.putToken(sha(token), { email, expiresAt: now + TOKEN_TTL_SEC });
  return token;
}

export async function checkToken(store: CodeStore, email: string, token: unknown): Promise<void> {
  const fail = new Error("Verify your email to see your tastings.");
  if (typeof token !== "string" || token.length < 20 || token.length > 100) throw fail;
  const item = await store.getToken(sha(token));
  if (!item || item.expiresAt <= store.now() || item.email !== email) throw fail;
}

export function codeEmail(code: string, appName: string) {
  return {
    subject: `Your ${appName} code: ${code}`,
    text: `Your ${appName} code is ${code}. It expires in 10 minutes. If you didn't ask for it, ignore this email.`,
    html: `<div style="font-family:sans-serif;line-height:1.5"><p>Your ${appName} code:</p><p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:8px 0">${code}</p><p style="color:#666;font-size:13px">It expires in 10 minutes. If you didn't ask for it, ignore this email.</p></div>`,
  };
}
