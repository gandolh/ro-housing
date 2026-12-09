import { describe, expect, it } from "vitest";

process.env.RO_HOUSING_DB = ":memory:";
const { db } = await import("./index.ts");

describe("a fresh database", () => {
  it("has no source rows: an import makes each one", () => {
    expect(db.prepare("SELECT id FROM sources").all()).toEqual([]);
  });

  it("is at the latest data version", () => {
    expect(db.pragma("user_version", { simple: true })).toBe(3);
  });
});
