import { describe, expect, it } from "vitest";
import { fold } from "./fold.ts";

describe("fold", () => {
  it("lowercases and drops Romanian accents, both comma and cedilla forms", () => {
    expect(fold("Girocului ȘȚĂÎÂ şţ")).toBe("girocului staia st");
    expect(fold("Dâmbovița")).toBe("dambovita");
  });

  it("leaves other text alone", () => {
    expect(fold("2 camere € 50m²")).toBe("2 camere € 50m²");
  });
});
