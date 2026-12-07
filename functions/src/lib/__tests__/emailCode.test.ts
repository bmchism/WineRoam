import { describe, it, expect } from "vitest";
import { requestCode, verifyCode, checkToken, RateLimited, type CodeStore, type CodeItem, type TokenItem } from "../emailCode.js";

function fakeStore(opts: { sendOk?: boolean } = {}) {
  let t = 1_000_000;
  const codes = new Map<string, CodeItem>();
  const tokens = new Map<string, TokenItem>();
  const hits = new Map<string, number>();
  const sent: { to: string; code: string }[] = [];
  const store: CodeStore = {
    now: () => t,
    getCode: async (k) => codes.get(k),
    putCode: async (k, i) => void codes.set(k, i),
    delCode: async (k) => void codes.delete(k),
    getToken: async (k) => tokens.get(k),
    putToken: async (k, i) => void tokens.set(k, i),
    hit: async (b, max) => { const n = (hits.get(b) ?? 0) + 1; if (n > max) return false; hits.set(b, n); return true; },
    send: async (to, code) => { if (opts.sendOk === false) return false; sent.push({ to, code }); return true; },
  };
  return { store, sent, advance: (s: number) => void (t += s) };
}

describe("emailed codes", () => {
  it("issues a 6-digit code and exchanges it for a token tied to the email", async () => {
    const { store, sent } = fakeStore();
    await requestCode(store, "a@b.co", "1.2.3.4");
    expect(sent[0].code).toMatch(/^\d{6}$/);
    const token = await verifyCode(store, "a@b.co", sent[0].code);
    await expect(checkToken(store, "a@b.co", token)).resolves.toBeUndefined();
    await expect(checkToken(store, "other@b.co", token)).rejects.toThrow();
  });

  it("limits to 3 codes per address per hour", async () => {
    const { store } = fakeStore();
    for (let i = 0; i < 3; i++) await requestCode(store, "a@b.co", undefined);
    await expect(requestCode(store, "a@b.co", undefined)).rejects.toBeInstanceOf(RateLimited);
  });

  it("allows another 3 in the next hour", async () => {
    const { store, advance } = fakeStore();
    for (let i = 0; i < 3; i++) await requestCode(store, "a@b.co", undefined);
    advance(3600);
    await expect(requestCode(store, "a@b.co", undefined)).resolves.toBeUndefined();
  });

  it("caps one IP across many addresses", async () => {
    const { store } = fakeStore();
    for (let i = 0; i < 10; i++) await requestCode(store, `u${i}@b.co`, "9.9.9.9");
    await expect(requestCode(store, "u11@b.co", "9.9.9.9")).rejects.toBeInstanceOf(RateLimited);
  });

  it("rejects a wrong code and kills the code after 5 tries", async () => {
    const { store, sent } = fakeStore();
    await requestCode(store, "a@b.co", undefined);
    const good = sent[0].code;
    const wrong = good === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) await expect(verifyCode(store, "a@b.co", wrong)).rejects.toThrow();
    await expect(verifyCode(store, "a@b.co", good)).rejects.toThrow();
  });

  it("expires the code after 10 minutes", async () => {
    const { store, sent, advance } = fakeStore();
    await requestCode(store, "a@b.co", undefined);
    advance(601);
    await expect(verifyCode(store, "a@b.co", sent[0].code)).rejects.toThrow();
  });

  it("is single use", async () => {
    const { store, sent } = fakeStore();
    await requestCode(store, "a@b.co", undefined);
    await verifyCode(store, "a@b.co", sent[0].code);
    await expect(verifyCode(store, "a@b.co", sent[0].code)).rejects.toThrow();
  });

  it("expires the token after 12 hours and rejects junk tokens", async () => {
    const { store, sent, advance } = fakeStore();
    await requestCode(store, "a@b.co", undefined);
    const token = await verifyCode(store, "a@b.co", sent[0].code);
    await expect(checkToken(store, "a@b.co", undefined)).rejects.toThrow();
    await expect(checkToken(store, "a@b.co", "short")).rejects.toThrow();
    advance(12 * 3600 + 1);
    await expect(checkToken(store, "a@b.co", token)).rejects.toThrow();
  });

  it("drops the code and errors when sending fails", async () => {
    const { store } = fakeStore({ sendOk: false });
    await expect(requestCode(store, "a@b.co", undefined)).rejects.toThrow(/send/);
    await expect(verifyCode(store, "a@b.co", "123456")).rejects.toThrow();
  });
});
