import { describe, it, expect } from "vitest";
import { newHostToken, mayAdvance } from "../hostToken.js";

const createdAt = "2027-01-01T00:00:00.000Z";
const at = (hours: number) => Date.parse(createdAt) + hours * 3600_000;

describe("host token", () => {
  it("lets only the holder of the token advance", () => {
    const { token, hash } = newHostToken();
    const session = { hostTokenHash: hash, createdAt };
    expect(mayAdvance(session, token)).toBe(true);
    expect(mayAdvance(session, newHostToken().token)).toBe(false);
    expect(mayAdvance(session, undefined)).toBe(false);
    expect(mayAdvance(session, hash)).toBe(false);
  });

  it("allows older sessions without a hash for one day only", () => {
    expect(mayAdvance({ createdAt }, undefined, at(23))).toBe(true);
    expect(mayAdvance({ createdAt }, undefined, at(25))).toBe(false);
  });
});
