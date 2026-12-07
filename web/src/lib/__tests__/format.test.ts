import { describe, it, expect } from "vitest";
import { cleanNom } from "../format";

describe("cleanNom", () => {
  it("leaves a bare NOM number untouched", () => {
    expect(cleanNom("1619")).toBe("1619");
  });

  it("is a pass-through for wine (NOM numbers are tequila-only)", () => {
    expect(cleanNom("NOM-1619")).toBe("NOM-1619");
  });

  it("trims surrounding whitespace", () => {
    expect(cleanNom("  1142 ")).toBe("1142");
  });
});
