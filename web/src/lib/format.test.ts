import { describe, expect, it } from "vitest";
import { fmtPricePerSqm, pricePerSqm } from "./format.ts";

describe("price per m²", () => {
  it("rounds to whole euro", () => {
    expect(pricePerSqm(72000, 42)).toBe(1714);
  });

  it("is empty without both values", () => {
    expect(pricePerSqm(null, 42)).toBeNull();
    expect(pricePerSqm(72000, 0)).toBeNull();
    expect(fmtPricePerSqm(72000, null)).toBe("—");
  });
});
