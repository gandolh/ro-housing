import { describe, expect, it } from "vitest";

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

  it("starts without the two retired sources", () => {
    expect(enabledOf("imobiliare")).toBeUndefined();
    expect(enabledOf("hitchmosher")).toBeUndefined();
  });

  it("keeps a row's tick box when the seed runs again", () => {
    db.prepare("UPDATE sources SET enabled = 1 WHERE id = 'blitz'").run();
    db.prepare("UPDATE sources SET enabled = 0 WHERE id = 'storia'").run();
    seedSources(db);
    expect(enabledOf("blitz")).toBe(1);
    expect(enabledOf("storia")).toBe(0);
  });
});
