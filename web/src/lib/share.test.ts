import { describe, expect, it } from "vitest";
import { mailtoUrl, smsUrl } from "./share";

describe("share links", () => {
  it("builds a mail link that cannot inject extra recipients", () => {
    expect(mailtoUrl("a@b.com?bcc=x@y.com", "Hi", "Code 1&2")).toBe("mailto:a@b.com%3Fbcc%3Dx@y.com?subject=Hi&body=Code%201%262");
  });
  it("keeps only phone characters", () => {
    expect(smsUrl("+1 (555) 010-2000", "Join")).toBe("sms:+15550102000?&body=Join");
  });
  it("clips very long bodies", () => {
    expect(mailtoUrl("", "s", "x".repeat(5000)).length).toBeLessThan(1900);
  });
});
