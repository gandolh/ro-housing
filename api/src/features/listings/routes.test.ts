import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testApp } from "../../testing/test-app.ts";

process.env.RO_HOUSING_DB = ":memory:";
const { db } = await import("../../db/index.ts");
db.exec(
  `INSERT INTO sources (id, display_name) VALUES ('storia', 'storia.ro'), ('imobiliare-feed', 'imobiliare.ro (RSS)')`,
);
const { listingsRoutes, upsertListing } = await import("./index.ts");

const LISTING_KEYS = [
  "id",
  "sourceId",
  "sourceUid",
  "url",
  "title",
  "priceEur",
  "pricePlusVat",
  "rooms",
  "sqm",
  "location",
  "firstSeen",
  "lastSeen",
  "starred",
  "gone",
  "history",
];

interface Listing {
  id: number;
  starred: boolean;
  gone: boolean;
  sourceUid: string;
  sourceId: string;
  history: { observedAt: number; priceEur: number | null }[];
}

describe("GET /api/listings", () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    upsertListing(
      "storia",
      { sourceUid: "s1", url: "https://example.com/1", title: "One", priceEur: 120000, sqm: 70.5, raw: {} },
      1000,
    );
    upsertListing("storia", { sourceUid: "s1", url: "https://example.com/1", priceEur: 110000, raw: {} }, 2000);
    upsertListing(
      "imobiliare-feed",
      { sourceUid: "i1", url: "https://example.com/2", priceEur: 90000, pricePlusVat: true, raw: {} },
      1500,
    );
    app = await testApp(async (a) => {
      await a.register(listingsRoutes);
    });
  });
  afterAll(() => app.close());

  const list = async (query = "") => app.inject({ url: `/api/listings${query}` });

  it("lists every listing with exactly the keys the web reads, and its price history", async () => {
    const res = await list();
    expect(res.statusCode).toBe(200);
    const listings = res.json<Record<string, unknown>[]>();
    expect(listings).toHaveLength(2);
    for (const listing of listings) {
      expect(Object.keys(listing)).toEqual(LISTING_KEYS);
    }
    const storia = res.json<Listing[]>().find((l) => l.sourceUid === "s1");
    expect(storia?.history).toEqual([
      { observedAt: 1000, priceEur: 120000 },
      { observedAt: 2000, priceEur: 110000 },
    ]);
    expect(Object.keys(storia?.history[0] ?? {})).toEqual(["observedAt", "priceEur"]);
  });

  it("sorts as asked, and filters by source", async () => {
    expect((await list("?sort=priceAsc")).json<Listing[]>().map((l) => l.sourceUid)).toEqual(["i1", "s1"]);
    expect((await list("?sort=priceDesc")).json<Listing[]>().map((l) => l.sourceUid)).toEqual(["s1", "i1"]);
    expect((await list()).json<Listing[]>().map((l) => l.sourceUid)).toEqual(["i1", "s1"]);
    expect((await list("?source=imobiliare-feed")).json<Listing[]>().map((l) => l.sourceId)).toEqual([
      "imobiliare-feed",
    ]);
    expect((await list("?source=nope")).json()).toEqual([]);
  });

  it("filters by words, max price and rooms", async () => {
    expect((await list("?q=zzz")).json()).toEqual([]);
    expect((await list("?q=")).json<Listing[]>()).toHaveLength(2);
    expect((await list("?maxPrice=100000")).json<Listing[]>().map((l) => l.sourceUid)).toEqual(["i1"]);
    expect((await list("?rooms=2,3")).json()).toEqual([]);
  });

  it("answers 400 for a query it does not know, in the error body", async () => {
    for (const query of ["?sort=bogus", "?sort=price", "?rooms=5", "?rooms=a", "?maxPrice=cheap", "?maxPrice=-1"]) {
      const res = await list(query);
      expect(res.statusCode, query).toBe(400);
      expect(Object.keys(res.json())).toEqual(["error"]);
    }
  });

  it("drops a column the table has and the schema does not name, and answers 500 for a stored value it rejects", async () => {
    db.exec("ALTER TABLE listings ADD COLUMN internal_note TEXT");
    db.prepare("UPDATE listings SET internal_note = 'x'").run();
    expect(JSON.stringify((await list()).json())).not.toContain("internal_note");

    db.prepare("UPDATE listings SET first_seen = 'long ago' WHERE source_uid = 's1'").run();
    const broken = await list();
    expect(broken.statusCode).toBe(500);
    expect(broken.json()).toEqual({ error: "The server hit an error. Try again, or check its log." });
    expect(broken.body).not.toContain("long ago");
    db.prepare("UPDATE listings SET first_seen = 1000 WHERE source_uid = 's1'").run();
  });
});

describe("the star routes", () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    db.exec("DELETE FROM price_history; DELETE FROM listings;");
    upsertListing("storia", { sourceUid: "a", url: "https://example.com/a", title: "A", priceEur: 1, raw: {} }, 1000);
    upsertListing("storia", { sourceUid: "b", url: "https://example.com/b", title: "B", priceEur: 2, raw: {} }, 1000);
    app = await testApp(async (a) => {
      await a.register(listingsRoutes);
    });
  });
  afterAll(() => app.close());

  const list = async (query = "") => (await app.inject({ url: `/api/listings${query}` })).json<Listing[]>();
  const idOf = async (uid: string) => (await list()).find((l) => l.sourceUid === uid)?.id ?? 0;

  it("stars with PUT, unstars with DELETE, and answers 204 both times", async () => {
    const id = await idOf("a");
    expect((await app.inject({ method: "PUT", url: `/api/listings/${id}/star` })).statusCode).toBe(204);
    expect((await list()).map((l) => [l.sourceUid, l.starred])).toEqual([
      ["b", false],
      ["a", true],
    ]);
    expect((await list("?starred=1")).map((l) => l.sourceUid)).toEqual(["a"]);
    expect((await app.inject({ method: "DELETE", url: `/api/listings/${id}/star` })).statusCode).toBe(204);
    expect((await list("?starred=1")).map((l) => l.sourceUid)).toEqual([]);
  });

  it("answers 404 for an unknown id and 400 for a bad one", async () => {
    for (const method of ["PUT", "DELETE"] as const) {
      const missing = await app.inject({ method, url: "/api/listings/99999/star" });
      expect(missing.statusCode).toBe(404);
      expect(missing.json()).toEqual({ error: "not found" });
      expect((await app.inject({ method, url: "/api/listings/abc/star" })).statusCode).toBe(400);
    }
  });

  it("lists a starred gone listing under starred=1 with gone true, and hides it otherwise", async () => {
    const id = await idOf("b");
    await app.inject({ method: "PUT", url: `/api/listings/${id}/star` });
    db.prepare("UPDATE listings SET gone_at = 2000 WHERE id = ?").run(id);
    expect((await list()).map((l) => l.sourceUid)).toEqual(["a"]);
    expect((await list("?starred=1")).map((l) => [l.sourceUid, l.gone])).toEqual([["b", true]]);
    expect((await app.inject({ url: "/api/listings?starred=0" })).statusCode).toBe(400);
  });
});
