import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("PromoCodeBox", () => {
  it("does not render a nested form so checkout apply works", () => {
    const source = readFileSync(
      resolve(process.cwd(), "components/cart/PromoCodeBox.tsx"),
      "utf8"
    );

    expect(source).not.toMatch(/<form[\s>]/);
    expect(source).toContain('type="button"');
    expect(source).toContain("applyPromoCode");
  });
});
