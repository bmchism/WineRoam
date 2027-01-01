import type { Bottle } from "../types";
import type { Flight } from "../data/flights";
import { loadRatings } from "./tasting";
import { listMyHistoryApi, saveMyTastingApi, deleteMyTastingApi, listEmailHistoryApi, saveEmailTastingApi, deleteEmailTastingApi, type CloudTasting } from "./api";
import { getIdentity, getEmailToken } from "./identity";

// A finished tasting, summarized. Stored locally for everyone and synced to the
// account (DynamoDB under USER#sub) when the taster is signed in. Keyed by
// flight id so each flight keeps the taster's most recent run.

export interface TastingEntry {
  id: string;
  flightId: string;
  title: string;
  bottleCount: number;
  avgScore: number;
  quizCorrect: number | null;
  quizTotal: number | null;
  mode: string; // "solo" | "live"
  createdAt: string;
}

const KEY = "agave.history";

// `owner` is the guest email a tasting was recorded under. It stays on this
// device and says which entries to upload once that email is verified.
type LocalEntry = TastingEntry & { owner?: string };

function loadLocal(): LocalEntry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}
function saveLocal(entries: LocalEntry[]) {
  localStorage.setItem(KEY, JSON.stringify(entries));
}

// Build a summary entry from a flight's saved ratings.
export function summarize(
  flight: Flight,
  bottles: Bottle[],
  extra: { mode?: string; quizCorrect?: number | null; quizTotal?: number | null } = {}
): TastingEntry {
  const ratings = loadRatings(flight.id);
  const scored = bottles.map((b) => ratings[b.id]?.overall ?? 0).filter((n) => n > 0);
  const avg = scored.length ? Math.round((scored.reduce((s, n) => s + n, 0) / scored.length) * 10) / 10 : 0;
  return {
    id: flight.id,
    flightId: flight.id,
    title: flight.title,
    bottleCount: bottles.length,
    avgScore: avg,
    quizCorrect: extra.quizCorrect ?? null,
    quizTotal: extra.quizTotal ?? null,
    mode: extra.mode ?? "solo",
    createdAt: new Date().toISOString(),
  };
}

// Persist locally; also sync to the account when signed in, or to the typed
// email once it has been verified with an emailed code.
export async function recordTasting(entry: TastingEntry, signedIn: boolean): Promise<void> {
  const who = signedIn ? null : getIdentity();
  const all = loadLocal().filter((e) => e.id !== entry.id);
  all.unshift(who ? { ...entry, owner: who.email } : entry);
  saveLocal(all);
  if (signedIn) {
    await saveMyTastingApi(entry as CloudTasting).catch(() => {});
    return;
  }
  const token = who ? getEmailToken(who.email) : null;
  if (who && token) await saveEmailTastingApi(who.email, entry as CloudTasting, token).catch(() => {});
}

// Cloud history when signed in, else the email's history merged with local.
export async function loadHistory(signedIn: boolean): Promise<TastingEntry[]> {
  if (signedIn) {
    const cloud = await listMyHistoryApi().catch(() => null);
    if (cloud) return cloud as TastingEntry[];
  }
  const local = loadLocal();
  const who = getIdentity();
  const token = who ? getEmailToken(who.email) : null;
  if (!signedIn && who && token) {
    const remote = await listEmailHistoryApi(who.email, token).catch(() => null);
    if (remote) {
      const byId = new Map<string, LocalEntry>((remote as TastingEntry[]).map((e) => [e.id, e]));
      // Upload tastings recorded under this email before it was verified.
      for (const entry of local) {
        const saved = byId.get(entry.id);
        if (saved && saved.createdAt >= entry.createdAt) continue;
        byId.set(entry.id, entry);
        const { owner, ...cloud } = entry;
        if (owner === who.email) await saveEmailTastingApi(who.email, cloud as CloudTasting, token).catch(() => {});
      }
      const merged = [...byId.values()].sort((x, y) => (y.createdAt || "").localeCompare(x.createdAt || ""));
      saveLocal(merged);
      return merged;
    }
  }
  return local;
}

export async function removeTasting(id: string, signedIn: boolean): Promise<void> {
  saveLocal(loadLocal().filter((e) => e.id !== id));
  if (signedIn) {
    await deleteMyTastingApi(id).catch(() => {});
    return;
  }
  const who = getIdentity();
  const token = who ? getEmailToken(who.email) : null;
  if (who && token) await deleteEmailTastingApi(who.email, id, token).catch(() => {});
}
