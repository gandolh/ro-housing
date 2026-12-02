import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

process.env.RO_HOUSING_DB = ":memory:";
const { buildApp } = await import("../../app.ts");
const { loadConfig } = await import("../../config.ts");
const { db } = await import("../../db/index.ts");
const { openAccounts, seedUser } = await import("../../plugins/accounts.ts");

const PUBLIC = "https://example.com";
const TOKEN = "made-up-import-token-for-tests-1";
const CONFIG = { PUBLIC_ORIGIN: PUBLIC, HOST: "0.0.0.0", RO_HOUSING_DISABLE_ISSUES: "1" };
const IMPORT_URL = "/ro-housing-api/api/import";

interface Row {
  source_uid: string;
  url: string;
  title: string | null;
  price_eur: number | null;
  rooms: number | null;
  sqm: number | null;
  first_seen: number;
  last_seen: number;
  gone_at: number | null;
  card_text: string | null;
}

interface SourceRow {
  id: string;
  display_name: string;
  enabled: number;
  last_run_at: number | null;
  last_run_ok: number | null;
  last_run_count: number | null;
}

const listing = (uid: string, priceEur = 90000) => ({
  sourceUid: uid,
  url: `https://www.example.com/oferta/${uid}`,
  title: `Flat ${uid}`,
  priceEur,
  rooms: 2,
  sqm: 54.5,
  location: "Fabric",
  text: "2 camere, Fabric, etaj 3",
  raw: { snippet: "2 camere, Fabric, etaj 3" },
});

const run = (sourceId: string, listings: unknown[], extra: Record<string, unknown> = {}) => ({
  source: { id: sourceId, displayName: `${sourceId}.ro` },
  ok: true,
  complete: true,
  listings,
  ...extra,
});

const rowsOf = (sourceId: string) =>
  db.prepare("SELECT * FROM listings WHERE source_id = ? ORDER BY source_uid").all(sourceId) as Row[];

const historyOf = (sourceId: string) =>
  db
    .prepare(
      `SELECT listings.source_uid, price_history.observed_at, price_history.price_eur
       FROM price_history JOIN listings ON listings.id = price_history.listing_id
       WHERE listings.source_id = ? ORDER BY listings.source_uid, price_history.observed_at`,
    )
    .all(sourceId);

const sourceOf = (id: string) => db.prepare("SELECT * FROM sources WHERE id = ?").get(id) as SourceRow | undefined;

const tick = () => vi.setSystemTime(Date.now() + 1000);

async function signIn(app: FastifyInstance): Promise<string> {
  const login = await app.inject({
    method: "POST",
    url: "/ro-housing-api/auth/login",
    headers: { origin: PUBLIC, host: "example.com" },
    payload: { username: "owner", password: "a long test passphrase" },
  });
  expect(login.statusCode).toBe(200);
  return String(login.headers["set-cookie"]).split(";")[0] ?? "";
}

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-02T12:00:00Z"));
  await seedUser(openAccounts(db), { username: "owner", password: "a long test passphrase" });
});
afterAll(() => {
  vi.useRealTimers();
});

describe("POST /api/import with RO_HOUSING_IMPORT_TOKEN set", () => {
  let app: FastifyInstance;
  let cookie = "";
  const logs: string[] = [];

  const post = (body: object | string, headers: Record<string, string> = { authorization: `Bearer ${TOKEN}` }) => {
    tick();
    return app.inject({ method: "POST", url: IMPORT_URL, headers: { host: "example.com", ...headers }, payload: body });
  };

  beforeAll(async () => {
    expect(TOKEN).toHaveLength(32);
    app = await buildApp(loadConfig({ ...CONFIG, RO_HOUSING_IMPORT_TOKEN: TOKEN }), {
      server: { logger: { level: "trace", stream: { write: (line: string) => logs.push(line) } } },
    });
    cookie = await signIn(app);
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(() => {
    tick();
  });

  it("answers 401 to no bearer, a wrong one, or one that is not a bearer", async () => {
    const tries: Record<string, string>[] = [
      {},
      { authorization: "Bearer made-up-import-token-for-tests-2" },
      { authorization: `Bearer ${TOKEN}x` },
      { authorization: `Basic ${TOKEN}` },
      { authorization: TOKEN },
    ];
    for (const headers of tries) {
      const res = await post(run("refused", [listing("a")]), headers);
      expect(res.statusCode, JSON.stringify(headers)).toBe(401);
      expect(res.json()).toEqual({ error: "unauthorized" });
    }
    expect(sourceOf("refused")).toBeUndefined();
  });

  it("answers 401 to a signed-in session without the bearer", async () => {
    const res = await post(run("session-only", [listing("a")]), { cookie, origin: PUBLIC });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual({ error: "unauthorized" });
    expect(sourceOf("session-only")).toBeUndefined();

    const badBody = await post({ nonsense: true }, { cookie, origin: PUBLIC });
    expect(badBody.statusCode).toBe(401);
  });

  it("opens no other route with the token", async () => {
    for (const [method, url] of [
      ["GET", "/api/listings"],
      ["GET", "/api/sources"],
      ["POST", "/api/refresh"],
      ["PUT", "/api/sources/storia"],
      ["GET", "/api/import"],
      ["POST", "/api/import/"],
    ] as const) {
      const res = await app.inject({
        method,
        url,
        headers: { authorization: `Bearer ${TOKEN}` },
        ...(method === "PUT" ? { payload: { enabled: false } } : {}),
      });
      expect(res.statusCode, `${method} ${url}`).toBe(401);
    }
  });

  it("imports a batch and answers its counts, with or without the API prefix", async () => {
    const res = await post(run("good", [listing("a"), listing("b", 120000)]));
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ returned: 2, inserted: 2, updated: 0, priceChanges: 0, gone: 0, skipped: 0 });
    expect(rowsOf("good").map((r) => [r.source_uid, r.price_eur, r.rooms, r.sqm, r.card_text])).toEqual([
      ["a", 90000, 2, 54.5, "2 camere, Fabric, etaj 3"],
      ["b", 120000, 2, 54.5, "2 camere, Fabric, etaj 3"],
    ]);
    expect(historyOf("good")).toHaveLength(2);

    tick();
    const bare = await app.inject({
      method: "POST",
      url: "/api/import",
      headers: { authorization: `Bearer ${TOKEN}` },
      payload: run("bare", [listing("a")]),
    });
    expect(bare.json()).toMatchObject({ inserted: 1 });
  });

  it("changes no row but last_seen and the source's last run when the same body comes again", async () => {
    const body = run("same", [listing("a"), listing("b")]);
    await post(body);
    const before = rowsOf("same");
    const historyBefore = historyOf("same");
    const res = await post(body);
    expect(res.json()).toEqual({ returned: 2, inserted: 0, updated: 2, priceChanges: 0, gone: 0, skipped: 0 });
    expect(historyOf("same")).toEqual(historyBefore);
    const after = rowsOf("same");
    expect(after.map(({ last_seen: _seen, ...rest }) => rest)).toEqual(
      before.map(({ last_seen: _seen, ...rest }) => rest),
    );
    expect(after.map((r) => r.last_seen)).toEqual([Date.now(), Date.now()]);
    expect(before.map((r) => r.last_seen)).not.toContain(Date.now());
    expect(sourceOf("same")?.last_run_at).toBe(Date.now());
  });

  it("adds one price-history row for a changed price", async () => {
    await post(run("price", [listing("a"), listing("b")]));
    const res = await post(run("price", [listing("a", 85000), listing("b")]));
    expect(res.json()).toMatchObject({ inserted: 0, updated: 2, priceChanges: 1 });
    expect(historyOf("price").filter((h) => (h as { source_uid: string }).source_uid === "a")).toHaveLength(2);
    expect(historyOf("price")).toHaveLength(3);
  });

  it("marks a listing missing from a complete run gone, and clears the mark when it is seen again", async () => {
    await post(run("gone", [listing("a"), listing("b")]));
    const res = await post(run("gone", [listing("a")]));
    expect(res.json()).toMatchObject({ gone: 1 });
    const goneAt = Date.now();
    expect(rowsOf("gone").map((r) => [r.source_uid, r.gone_at])).toEqual([
      ["a", null],
      ["b", goneAt],
    ]);

    const back = await post(run("gone", [listing("a"), listing("b")]));
    expect(back.json()).toMatchObject({ inserted: 0, updated: 2, gone: 0 });
    expect(rowsOf("gone").map((r) => r.gone_at)).toEqual([null, null]);
  });

  it("marks nothing gone after an incomplete run", async () => {
    await post(run("partial", [listing("a"), listing("b")]));
    const res = await post(run("partial", [listing("a")], { complete: false }));
    expect(res.json()).toMatchObject({ updated: 1, gone: 0 });
    expect(rowsOf("partial").map((r) => r.gone_at)).toEqual([null, null]);
    expect(sourceOf("partial")).toMatchObject({ last_run_ok: 1, last_run_count: 1 });
  });

  it("marks nothing gone after an empty run, and records a count of 0", async () => {
    await post(run("empty", [listing("a")]));
    const res = await post(run("empty", []));
    expect(res.json()).toEqual({ returned: 0, inserted: 0, updated: 0, priceChanges: 0, gone: 0, skipped: 0 });
    expect(rowsOf("empty").map((r) => r.gone_at)).toEqual([null]);
    expect(sourceOf("empty")).toMatchObject({ last_run_ok: 1, last_run_count: 0, last_run_at: Date.now() });
  });

  it("marks nothing gone when every listing of a complete run was skipped", async () => {
    await post(run("all-skipped", [listing("a")]));
    const res = await post(run("all-skipped", [{ ...listing("b"), url: "/oferta/b" }]));
    expect(res.json()).toMatchObject({ skipped: 1, gone: 0 });
    expect(rowsOf("all-skipped").map((r) => r.gone_at)).toEqual([null]);
  });

  it("changes only the source's run fields after a failed run", async () => {
    await post(run("failed", [listing("a")]));
    const rows = rowsOf("failed");
    const history = historyOf("failed");
    const res = await post(run("failed", [listing("a", 50000), listing("b")], { ok: false, error: "HTTP 503" }));
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ returned: 2, inserted: 0, updated: 0, priceChanges: 0, gone: 0, skipped: 0 });
    expect(rowsOf("failed")).toEqual(rows);
    expect(historyOf("failed")).toEqual(history);
    expect(sourceOf("failed")).toMatchObject({ last_run_ok: 0, last_run_count: null, last_run_at: Date.now() });
  });

  it("gives a source it has not seen its row, unticked, and keeps the name up to date", async () => {
    expect(sourceOf("brand-new-site")).toBeUndefined();
    await post(run("brand-new-site", [listing("a")]));
    expect(sourceOf("brand-new-site")).toMatchObject({
      display_name: "brand-new-site.ro",
      enabled: 0,
      last_run_ok: 1,
      last_run_count: 1,
    });
    await post({
      ...run("brand-new-site", [listing("a")]),
      source: { id: "brand-new-site", displayName: "Brand New" },
    });
    expect(sourceOf("brand-new-site")?.display_name).toBe("Brand New");
  });

  it("skips and counts a listing whose URL is not http or https, and imports the rest", async () => {
    const res = await post(
      run("urls", [
        listing("good"),
        { ...listing("script"), url: "javascript:alert(1)" },
        { ...listing("data"), url: "data:text/html,<b>x</b>" },
        { ...listing("relative"), url: "/oferta/relative" },
        { ...listing(""), url: "https://www.example.com/oferta/no-id" },
        { ...listing("plain"), url: "http://www.example.com/oferta/plain" },
      ]),
    );
    expect(res.json()).toEqual({ returned: 6, inserted: 2, updated: 0, priceChanges: 0, gone: 0, skipped: 4 });
    expect(rowsOf("urls").map((r) => r.source_uid)).toEqual(["good", "plain"]);
  });

  it("stores a number out of range or a fraction of a room empty, and cuts long text", async () => {
    await post(
      run("odd-fields", [
        { ...listing("fraction"), rooms: 2.5, sqm: 1.2 },
        { ...listing("price"), priceEur: 500, rooms: 25, sqm: 5000 },
        {
          sourceUid: "long",
          url: "https://www.example.com/oferta/long",
          title: "t".repeat(400),
          location: "l".repeat(300),
          text: "x".repeat(2000),
          priceEur: 92033.4,
        },
      ]),
    );
    const rows = Object.fromEntries(rowsOf("odd-fields").map((r) => [r.source_uid, r]));
    expect(rows.fraction).toMatchObject({ rooms: null, sqm: null, price_eur: 90000 });
    expect(rows.price).toMatchObject({ price_eur: null, rooms: null, sqm: null });
    expect(rows.long?.title).toHaveLength(300);
    expect(rows.long?.card_text).toHaveLength(1000);
    expect(rows.long?.price_eur).toBe(92033);
    expect(db.prepare("SELECT location FROM listings WHERE source_uid = 'long'").get()).toEqual({
      location: "l".repeat(200),
    });
  });

  it("answers 400 to a batch of the wrong shape and stores nothing", async () => {
    const { source: _source, ...noSource } = run("shape", [listing("a")]);
    for (const body of [
      noSource,
      run("Bad Id!", [listing("a")]),
      run("x".repeat(41), [listing("a")]),
      { ...run("shape", [listing("a")]), source: { id: "shape", displayName: "n".repeat(81) } },
      run("shape", [listing("a")], { ok: "yes" }),
      run("shape", [listing("a")], { complete: undefined }),
      run("shape", [{ url: "https://www.example.com/oferta/a" }]),
      run("shape", [{ ...listing("a"), priceEur: "90000" }]),
      run("shape", [{ ...listing("a"), raw: ["not", "an", "object"] }]),
      run(
        "shape",
        Array.from({ length: 2001 }, (_, i) => ({ sourceUid: String(i), url: `https://www.example.com/oferta/${i}` })),
      ),
    ]) {
      const res = await post(body);
      expect(res.statusCode, JSON.stringify(body).slice(0, 120)).toBe(400);
      expect(Object.keys(res.json())).toEqual(["error"]);
    }
    expect(sourceOf("shape")).toBeUndefined();
  });

  it("takes a batch past Fastify's 1 MB default and refuses one past 5 MB", async () => {
    const big = run("big", [{ ...listing("a"), raw: { pad: "x".repeat(2 * 1024 * 1024) } }]);
    expect((await post(big)).statusCode).toBe(200);

    const huge = JSON.stringify(run("huge", [{ ...listing("a"), raw: { pad: "x".repeat(5 * 1024 * 1024) } }]));
    const res = await post(huge, { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" });
    expect(res.statusCode).toBe(413);
    expect(Object.keys(res.json())).toEqual(["error"]);
    expect(sourceOf("huge")).toBeUndefined();
  });

  it("rolls the whole import back when one write fails", async () => {
    db.exec(`CREATE TEMP TRIGGER poison BEFORE INSERT ON listings WHEN NEW.source_uid = 'poison'
             BEGIN SELECT RAISE(ABORT, 'poisoned'); END`);
    try {
      const res = await post(run("rollback", [listing("a"), listing("poison"), listing("b")]));
      expect(res.statusCode).toBe(500);
      expect(res.json()).toEqual({ error: "Something went wrong on the server." });
      expect(sourceOf("rollback")).toBeUndefined();
      expect(rowsOf("rollback")).toEqual([]);
      expect(historyOf("rollback")).toEqual([]);
    } finally {
      db.exec("DROP TRIGGER temp.poison");
    }
  });

  it("never writes the token to the log", () => {
    expect(logs.length).toBeGreaterThan(0);
    expect(logs.join("\n")).not.toContain(TOKEN);
  });
});

describe("POST /api/import without RO_HOUSING_IMPORT_TOKEN", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp(loadConfig(CONFIG));
  });
  afterAll(async () => {
    await app.close();
  });

  it("is not there: a signed-in session gets 404", async () => {
    const cookie = await signIn(app);
    const res = await app.inject({
      method: "POST",
      url: IMPORT_URL,
      headers: { cookie, origin: PUBLIC, host: "example.com", authorization: `Bearer ${TOKEN}` },
      payload: run("off", [listing("a")]),
    });
    expect(res.statusCode).toBe(404);
  });

  it("lets no bearer past the session", async () => {
    const res = await app.inject({
      method: "POST",
      url: IMPORT_URL,
      headers: { host: "example.com", authorization: `Bearer ${TOKEN}` },
      payload: run("off", [listing("a")]),
    });
    expect(res.statusCode).toBe(401);
    expect(sourceOf("off")).toBeUndefined();
  });
});
