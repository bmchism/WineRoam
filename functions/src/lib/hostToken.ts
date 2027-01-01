import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

// Only whoever started a live session may drive it. startSession hands that
// device a random token; the session row keeps just its hash.

// Sessions created before host tokens carry no hash. They stay usable for a
// day so a tasting already in progress is not cut off.
const LEGACY_WINDOW_MS = 24 * 60 * 60 * 1000;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export function newHostToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: sha(token) };
}

export function mayAdvance(
  session: { hostTokenHash?: string; createdAt: string },
  token: unknown,
  nowMs: number = Date.now()
): boolean {
  if (!session.hostTokenHash) return nowMs - Date.parse(session.createdAt) < LEGACY_WINDOW_MS;
  if (typeof token !== "string" || token.length > 100) return false;
  return timingSafeEqual(Buffer.from(sha(token)), Buffer.from(session.hostTokenHash));
}
