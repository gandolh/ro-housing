import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testApp } from "../../testing/test-app.ts";

process.env.RO_HOUSING_DB = ":memory:";
const { db } = await import("../../db/index.ts");
db.exec(
  `INSERT INTO sources (id, display_name) VALUES ('storia', 'storia.ro'), ('imobiliare-feed', 'imobiliare.ro (RSS)')`,
);
const { sourcesRoutes } = await import("./index.ts");

const SOURCE_KEYS = ["id", "displayName", "lastRunAt", "lastRunOk", "lastRunCount"];

describe("the sources routes", () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await testApp(async (a) => {
      await a.register(sourcesRoutes);
    });
  });
  afterAll(() => app.close());

  it("lists every source with exactly the keys the web reads", async () => {
    const res = await app.inject({ url: "/api/sources" });
    expect(res.statusCode).toBe(200);
    const sources = res.json<Record<string, unknown>[]>();
    expect(sources.map((s) => s.id)).toContain("imobiliare-feed");
    for (const source of sources) expect(Object.keys(source)).toEqual(SOURCE_KEYS);
    expect(sources.find((s) => s.id === "storia")).toMatchObject({ lastRunAt: null, lastRunOk: null });
  });

  it("has no PUT route: a source is changed only by an import", async () => {
    const res = await app.inject({ method: "PUT", url: "/api/sources/storia", payload: { enabled: false } });
    expect(res.statusCode).toBe(404);
  });

  it("drops a column the table has and the schema does not name, and answers 500 for a stored value it rejects", async () => {
    db.exec("ALTER TABLE sources ADD COLUMN internal_note TEXT");
    db.prepare("UPDATE sources SET internal_note = 'x' WHERE id = 'storia'").run();
    const res = await app.inject({ url: "/api/sources" });
    expect(JSON.stringify(res.json())).not.toContain("internal_note");

    db.prepare("UPDATE sources SET last_run_at = 'yesterday' WHERE id = 'storia'").run();
    const broken = await app.inject({ url: "/api/sources" });
    expect(broken.statusCode).toBe(500);
    expect(broken.json()).toEqual({ error: "The server hit an error. Try again, or check its log." });
    expect(broken.body).not.toContain("yesterday");
    db.prepare("UPDATE sources SET last_run_at = NULL WHERE id = 'storia'").run();
  });
});
