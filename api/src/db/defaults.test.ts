import { describe, expect, it } from "vitest";

// The database module opens its connection when it loads: point it at memory first.
process.env.RO_HOUSING_DB = ":memory:";
const { db, seedSources } = await import("./index.ts");

function enabledOf(id: string): number | undefined {
  const row = db.prepare("SELECT enabled FROM sources WHERE id = ?").get(id) as { enabled: number } | undefined;
  return row?.enabled;
}

describe("a fresh database's sources", () => {
  it("starts with storia and the imobiliare feed ticked", () => {
    expect(enabledOf("storia")).toBe(1);
    expect(enabledOf("imobiliare-feed")).toBe(1);
  });

  it("starts with imobiliare.ro's search unticked", () => {
    expect(enabledOf("imobiliare")).toBe(0);
  });

  it("keeps a row's tick box when the seed runs again", () => {
    db.prepare("UPDATE sources SET enabled = 1 WHERE id = 'imobiliare'").run();
    db.prepare("UPDATE sources SET enabled = 0 WHERE id = 'storia'").run();
    seedSources(db);
    expect(enabledOf("imobiliare")).toBe(1);
    expect(enabledOf("storia")).toBe(0);
  });
});
