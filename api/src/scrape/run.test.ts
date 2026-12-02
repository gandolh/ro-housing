import type { FastifyInstance } from "fastify";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi, type Mock } from "vitest";
import type { Adapter, ScrapedListing } from "../adapters/types.ts";

process.env.RO_HOUSING_DB = ":memory:";
const { buildApp } = await import("../app.ts");
const { loadConfig } = await import("../config.ts");
const { db } = await import("../db/index.ts");
const { ADAPTER_REGISTRY } = await import("../adapters/index.ts");
const { EXIT, MAX_PAGES, PAGE_PAUSE_MS, parseSources, refresh } = await import("./run.ts");

const TOKEN = "made-up-import-token-for-tests-1";
const WRONG_TOKEN = "made-up-import-token-for-tests-2";
const FIXTURE = new URL("./fixtures/sample-run.jsonl", import.meta.url);

const listing = (uid: string, priceEur = 90000): ScrapedListing => ({
  sourceUid: uid,
  url: `https://www.example.com/oferta/${uid}`,
  title: `Flat ${uid}`,
  priceEur,
  rooms: 2,
  sqm: 54,
  location: "Fabric",
  raw: { snippet: `2 camere, Fabric, ${uid}` },
});

function fake(id: string, scrape: Adapter["scrape"]): Adapter & { scrape: Mock<Adapter["scrape"]> } {
  return { id, displayName: `${id.toLowerCase().replace("_", "-")}.ro`, scrape: vi.fn(scrape) };
}

const registry = {
  alpha: fake("alpha", async () => [listing("a1"), listing("a2", 120000)]),
  beta: fake("beta", async () => {
    throw new Error("HTTP 403 for https://beta.example/search\nmore detail on a second line");
  }),
  gamma: fake("gamma", async () => []),
  Not_Valid: fake("Not_Valid", async () => [listing("n1")]),
};

const sourcesJson = (...ids: string[]) =>
  JSON.stringify(ids.map((id) => ({ id, url: `https://${id}.example/search` })));

interface Run {
  code: number;
  out: string[];
  err: string[];
  posts: string[];
}

let app: FastifyInstance;
let apiUrl = "";

async function run(
  argv: string[],
  options: {
    sources?: string;
    token?: string | undefined;
    url?: string;
    files?: Record<string, string>;
    signal?: AbortSignal;
    pauses?: number[];
    registry?: Record<string, Adapter>;
  } = {},
): Promise<Run> {
  const out: string[] = [];
  const err: string[] = [];
  const posts: string[] = [];
  const code = await refresh(argv, {
    registry: options.registry ?? registry,
    readSources: () => options.sources ?? sourcesJson("alpha"),
    readRunFile: (path) => {
      const text = options.files?.[path];
      if (text === undefined) throw Object.assign(new Error("no such file"), { code: "ENOENT" });
      return text;
    },
    settings: () => ({
      url: options.url ?? apiUrl,
      token: "token" in options ? options.token : TOKEN,
      settingsFile: "/home/someone/.config/ro-housing/env",
    }),
    signal: options.signal ?? new AbortController().signal,
    out: (line) => out.push(line),
    err: (line) => err.push(line),
    pause: async (ms) => {
      options.pauses?.push(ms);
    },
    fetch: (input, init) => {
      posts.push(String(input));
      return fetch(input, init);
    },
  });
  return { code, out, err, posts };
}

const rowsOf = (sourceId: string) =>
  db
    .prepare("SELECT source_uid, price_eur, card_text FROM listings WHERE source_id = ? ORDER BY source_uid")
    .all(sourceId) as { source_uid: string; price_eur: number | null; card_text: string | null }[];

const sourceOf = (id: string) =>
  db.prepare("SELECT enabled, last_run_ok, last_run_count FROM sources WHERE id = ?").get(id) as
    { enabled: number; last_run_ok: number | null; last_run_count: number | null } | undefined;

const resetCalls = () => {
  for (const adapter of Object.values(registry)) adapter.scrape.mockClear();
};

async function closedPort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address = server.address();
  await new Promise<void>((done) => server.close(() => done()));
  if (address === null || typeof address === "string") throw new Error("no port");
  return address.port;
}

beforeAll(async () => {
  app = await buildApp(loadConfig({ RO_HOUSING_IMPORT_TOKEN: TOKEN, RO_HOUSING_DISABLE_ISSUES: "1" }));
  apiUrl = await app.listen({ port: 0, host: "127.0.0.1" });
});
afterAll(async () => {
  await app.close();
});

describe("npm run refresh against the import route", () => {
  it("posts one request per source, a scrape that throws as ok: false, and prints a line each and the total", async () => {
    resetCalls();
    const r = await run([], { sources: sourcesJson("alpha", "beta", "gamma") });

    expect(r.posts).toEqual([`${apiUrl}/api/import`, `${apiUrl}/api/import`, `${apiUrl}/api/import`]);
    expect(r.out).toEqual([
      "alpha.ro   ok      2 listings, 2 new, 0 price changes, 0 gone",
      "beta.ro    FAILED  HTTP 403 for https://beta.example/search",
      "gamma.ro   EMPTY   0 listings: the search URL or the page may have changed",
      "1 ok, 1 empty, 1 failed.",
    ]);
    expect(r.err).toEqual([]);
    expect(r.code).toBe(EXIT.problem);

    expect(rowsOf("alpha")).toEqual([
      { source_uid: "a1", price_eur: 90000, card_text: "2 camere, Fabric, a1" },
      { source_uid: "a2", price_eur: 120000, card_text: "2 camere, Fabric, a2" },
    ]);
    expect(sourceOf("alpha")).toEqual({ enabled: 0, last_run_ok: 1, last_run_count: 2 });
    expect(sourceOf("beta")).toEqual({ enabled: 0, last_run_ok: 0, last_run_count: null });
    expect(sourceOf("gamma")).toEqual({ enabled: 0, last_run_ok: 1, last_run_count: 0 });
    expect(registry.alpha.scrape).toHaveBeenCalledWith("https://alpha.example/search", expect.any(AbortSignal));
  });

  it("reports 0 new on a second run, and a changed price", async () => {
    await run(["--source", "alpha"]);
    registry.alpha.scrape.mockResolvedValueOnce([listing("a1"), listing("a2", 115000)]);
    const r = await run(["--source", "alpha"], { sources: sourcesJson("beta", "alpha") });
    expect(r.out).toEqual(["alpha.ro   ok      2 listings, 0 new, 1 price change, 0 gone", "1 ok, 0 empty, 0 failed."]);
    expect(r.code).toBe(EXIT.ok);
    expect(rowsOf("alpha").map((row) => row.price_eur)).toEqual([90000, 115000]);
  });

  it("--dry-run posts nothing, writes each run as a JSON line and the summary to stderr", async () => {
    resetCalls();
    const r = await run(["--dry-run"], { sources: sourcesJson("alpha", "beta"), token: undefined });
    expect(r.posts).toEqual([]);
    expect(r.code).toBe(EXIT.problem);
    expect(r.out).toHaveLength(2);
    const [alpha, beta] = r.out.map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(alpha).toEqual({
      source: { id: "alpha", displayName: "alpha.ro" },
      ok: true,
      complete: false,
      listings: [
        { ...listing("a1"), text: "2 camere, Fabric, a1" },
        { ...listing("a2", 120000), text: "2 camere, Fabric, a2" },
      ],
    });
    expect(beta).toMatchObject({ source: { id: "beta" }, ok: false, complete: false, listings: [] });
    expect(beta?.error).toMatch(/^HTTP 403 for https:\/\/beta\.example\/search\nmore detail/);
    expect(r.err).toEqual([
      "alpha.ro   ok      2 listings",
      "beta.ro    FAILED  HTTP 403 for https://beta.example/search",
      "1 ok, 0 empty, 1 failed.",
    ]);
  });

  it("--from imports what --dry-run wrote and scrapes nothing", async () => {
    const dry = await run(["--dry-run", "--source", "gamma"], { sources: sourcesJson("gamma") });
    registry.alpha.scrape.mockResolvedValueOnce([listing("f1")]);
    const dryAlpha = await run(["--dry-run"], { sources: sourcesJson("alpha") });
    resetCalls();

    const file = [...dryAlpha.out, ...dry.out].join("\n");
    const r = await run(["--from", "run.jsonl"], { files: { "run.jsonl": `${file}\n` } });
    expect(Object.values(registry).every((adapter) => adapter.scrape.mock.calls.length === 0)).toBe(true);
    expect(r.posts).toHaveLength(2);
    expect(r.out).toEqual([
      "alpha.ro   ok      1 listing, 1 new, 0 price changes, 0 gone",
      "gamma.ro   EMPTY   0 listings: the search URL or the page may have changed",
      "1 ok, 1 empty, 0 failed.",
    ]);
    expect(rowsOf("alpha").map((row) => row.source_uid)).toContain("f1");

    const one = await run(["--from", "run.jsonl", "--source", "gamma"], { files: { "run.jsonl": file } });
    expect(one.posts).toHaveLength(1);
    expect(one.out.at(-1)).toBe("0 ok, 1 empty, 0 failed.");
  });

  it("imports the sample run, then reports 0 new for it", async () => {
    const files = { "sample-run.jsonl": readFileSync(FIXTURE, "utf8") };
    const first = await run(["--from", "sample-run.jsonl"], { files });
    expect(first.out).toEqual([
      "foxfort.ro            ok      2 listings, 2 new, 0 price changes, 0 gone",
      "imobiliare.ro (RSS)   ok      2 listings, 2 new, 0 price changes, 0 gone",
      "storia.ro             ok      3 listings, 3 new, 0 price changes, 0 gone",
      "3 ok, 0 empty, 0 failed.",
    ]);
    expect(first.code).toBe(EXIT.ok);
    const again = await run(["--from", "sample-run.jsonl"], { files });
    expect(again.out.slice(0, 3).every((line) => line.includes(" 0 new,"))).toBe(true);
    expect(again.code).toBe(EXIT.ok);
    expect(rowsOf("storia")).toHaveLength(3);
  });

  it("prints REFUSED for a batch the server answers 400, carries on and exits 1", async () => {
    const r = await run([], { sources: sourcesJson("Not_Valid", "alpha") });
    expect(r.posts).toHaveLength(2);
    expect(r.out[0]).toMatch(/^not-valid\.ro {3}REFUSED the server refused the batch: .+/);
    expect(r.out[1]).toMatch(/^alpha\.ro {7}ok {6}2 listings, 0 new/);
    expect(r.out[2]).toBe("1 ok, 0 empty, 1 failed.");
    expect(r.code).toBe(EXIT.problem);
    expect(sourceOf("Not_Valid")).toBeUndefined();
  });

  it("stops with exit 3 when the server refuses the token, and scrapes nothing after", async () => {
    resetCalls();
    const r = await run([], { sources: sourcesJson("alpha", "beta"), token: WRONG_TOKEN });
    expect(r.code).toBe(EXIT.server);
    expect(r.posts).toHaveLength(1);
    expect(registry.beta.scrape).not.toHaveBeenCalled();
    expect(r.out).toEqual([]);
    expect(r.err[0]).toMatch(/refused the import token \(401\)/);
    expect(r.err.join("\n")).not.toContain(WRONG_TOKEN);
  });

  it("stops with exit 3 when the server can't be reached", async () => {
    const r = await run([], { url: `http://127.0.0.1:${await closedPort()}` });
    expect(r.code).toBe(EXIT.server);
    expect(r.err[0]).toMatch(/^Cannot reach http:\/\/127\.0\.0\.1:\d+\/api\/import: .*ECONNREFUSED/);
  });

  it("stops with exit 3 on a 404, as when RO_HOUSING_URL misses the API prefix", async () => {
    const r = await run([], { url: `${apiUrl}/elsewhere` });
    expect(r.code).toBe(EXIT.server);
    expect(r.err[0]).toMatch(/answered 404/);
  });

  it("needs the token unless --dry-run, and never asks for it on a dry run", async () => {
    resetCalls();
    const missing = await run([], { token: undefined });
    expect(missing.code).toBe(EXIT.usage);
    expect(missing.err[0]).toMatch(/RO_HOUSING_IMPORT_TOKEN is not set: put it in \/home\/someone/);
    expect(registry.alpha.scrape).not.toHaveBeenCalled();
    expect(missing.posts).toEqual([]);
  });

  it("exits 2 on a usage or sources.json mistake, before anything is scraped or posted", async () => {
    resetCalls();
    const cases: [string[], string | undefined, Record<string, string> | undefined, RegExp][] = [
      [["--source", "nope"], undefined, undefined, /--source nope: sources\.json has no such source/],
      [["--dry-run", "--from", "x"], undefined, undefined, /two halves/],
      [["--bogus"], undefined, undefined, /bogus/],
      [["stray"], undefined, undefined, /stray/],
      [[], sourcesJson("alpha", "alpha"), undefined, /twice/],
      [[], sourcesJson("delta"), undefined, /"delta", which has no adapter/],
      [[], JSON.stringify([{ id: "alpha", url: "file:///etc/passwd" }]), undefined, /not an http or https link/],
      [[], JSON.stringify([{ id: "alpha" }]), undefined, /must be a list/],
      [[], "{", undefined, /not JSON/],
      [[], "[]", undefined, /lists no source/],
      [["--from", "missing.jsonl"], undefined, undefined, /Cannot read missing\.jsonl: ENOENT/],
      [["--from", "bad.jsonl"], undefined, { "bad.jsonl": '{"source":1}\n' }, /bad\.jsonl, line 1: not a source's run/],
      [["--from", "blank.jsonl"], undefined, { "blank.jsonl": "\n\n" }, /holds no runs/],
      [["--from", "a.jsonl", "--source", "zeta"], undefined, { "a.jsonl": readFileSync(FIXTURE, "utf8") }, /no run/],
    ];
    for (const [argv, sources, files, message] of cases) {
      const r = await run(argv, { ...(sources !== undefined ? { sources } : {}), ...(files ? { files } : {}) });
      expect(r.code, argv.join(" ")).toBe(EXIT.usage);
      expect(r.err.join("\n"), argv.join(" ")).toMatch(message);
      expect(r.posts).toEqual([]);
    }
    expect(Object.values(registry).every((adapter) => adapter.scrape.mock.calls.length === 0)).toBe(true);
  });

  it("prints the flags for --help and exits 0", async () => {
    const r = await run(["--help"]);
    expect(r.code).toBe(EXIT.ok);
    expect(r.out[0]).toMatch(/--dry-run/);
  });

  it("stops on Ctrl+C: the scrape in progress gets its signal, and nothing is posted for it", async () => {
    const stopper = new AbortController();
    registry.alpha.scrape.mockImplementationOnce(
      (_url, signal) =>
        new Promise((_resolve, reject) => {
          signal?.addEventListener("abort", () => reject(new Error("browser closed")), { once: true });
          stopper.abort(new Error("stopped with Ctrl+C"));
        }),
    );
    resetCalls();
    const r = await run([], { sources: sourcesJson("alpha", "gamma"), signal: stopper.signal });
    expect(r.code).toBe(EXIT.stopped);
    expect(r.posts).toEqual([]);
    expect(registry.gamma.scrape).not.toHaveBeenCalled();
    expect(r.err[0]).toMatch(/^Stopped/);
  });
});

describe("sources.json", () => {
  it("names registered adapters with http or https search URLs, and leaves out imobiliare's search and hitchmosher", () => {
    const text = readFileSync(new URL("./sources.json", import.meta.url), "utf8");
    const sources = parseSources(text, ADAPTER_REGISTRY);
    expect(sources.length).toBeGreaterThan(0);
    const ids = sources.map((s) => s.id);
    expect(ids).not.toContain("imobiliare");
    expect(ids).not.toContain("hitchmosher");
    expect(ids).toContain("imobiliare-feed");
  });
});

describe("reading every page of a search", () => {
  const pageOf = (page: number, ...uids: string[]) => uids.map((uid) => listing(`${uid}-${page}`));

  function paged(id: string, scrape: Adapter["scrape"]): Adapter & { scrape: Mock<Adapter["scrape"]> } {
    return { ...fake(id, scrape), pageUrl: (url, n) => `${url}?page=${n}` };
  }

  async function dry(adapter: Adapter, pauses: number[] = []) {
    const r = await run(["--dry-run"], {
      sources: sourcesJson(adapter.id),
      pauses,
      signal: new AbortController().signal,
      registry: { [adapter.id]: adapter },
    });
    const line = JSON.parse(r.out[0] ?? "{}") as {
      ok: boolean;
      complete: boolean;
      error?: string;
      listings: unknown[];
    };
    return { line, r };
  }

  it("is complete when a page past the end adds nothing new, and pauses between pages", async () => {
    const adapter = paged("pg", async (url) => {
      if (url.endsWith("?page=2")) return pageOf(2, "x", "y");
      if (url.endsWith("?page=3")) return pageOf(2, "x", "y");
      return pageOf(1, "x", "y");
    });
    const pauses: number[] = [];
    const { line } = await dry(adapter, pauses);
    expect(line).toMatchObject({ ok: true, complete: true });
    expect(line.listings).toHaveLength(4);
    expect(adapter.scrape.mock.calls.map((c) => c[0])).toEqual([
      "https://pg.example/search",
      "https://pg.example/search?page=2",
      "https://pg.example/search?page=3",
    ]);
    expect(pauses).toEqual([PAGE_PAUSE_MS, PAGE_PAUSE_MS]);
  });

  it("stops at the page cap and is incomplete", async () => {
    const adapter = paged("cap", async (url) => pageOf(Number(new URL(url).searchParams.get("page") ?? 1), "a"));
    const { line } = await dry(adapter);
    expect(line).toMatchObject({ ok: true, complete: false });
    expect(line.listings).toHaveLength(MAX_PAGES);
    expect(adapter.scrape).toHaveBeenCalledTimes(MAX_PAGES);
  });

  it("is incomplete with no pageUrl, and reads one page", async () => {
    const adapter = fake("single", async () => pageOf(1, "s"));
    const { line } = await dry(adapter);
    expect(line).toMatchObject({ ok: true, complete: false });
    expect(adapter.scrape).toHaveBeenCalledTimes(1);
  });

  it("is incomplete when page 1 is empty, without asking for page 2", async () => {
    const adapter = paged("none", async () => []);
    const { line } = await dry(adapter);
    expect(line).toMatchObject({ ok: true, complete: false, listings: [] });
    expect(adapter.scrape).toHaveBeenCalledTimes(1);
  });

  it("is complete for the whole RSS feed from one document", async () => {
    const adapter = { ...fake("feed", async () => pageOf(1, "f")), wholeFeed: true };
    const { line } = await dry(adapter);
    expect(line).toMatchObject({ ok: true, complete: true });
    expect(adapter.scrape).toHaveBeenCalledTimes(1);
  });

  it("fails the source when page 1 throws", async () => {
    const adapter = paged("boom", async () => {
      throw new Error("HTTP 500");
    });
    const { line } = await dry(adapter);
    expect(line).toMatchObject({ ok: false, complete: false, error: "HTTP 500", listings: [] });
  });

  it("keeps pages 1 and 2 as ok and incomplete when page 3 throws", async () => {
    const adapter = paged("late", async (url) => {
      const page = Number(new URL(url).searchParams.get("page") ?? 1);
      if (page === 3) throw new Error("HTTP 404");
      return pageOf(page, "l");
    });
    const { line } = await dry(adapter);
    expect(line).toMatchObject({ ok: true, complete: false });
    expect(line.listings).toHaveLength(2);
  });

  it("gives storia a ?page=N address and leaves the RSS source whole", () => {
    const storia = ADAPTER_REGISTRY.storia;
    expect(storia?.pageUrl?.("https://www.example.com/ro/rezultate/vanzare/apartament/timis/timisoara", 3)).toBe(
      "https://www.example.com/ro/rezultate/vanzare/apartament/timis/timisoara?page=3",
    );
    expect(storia?.pageUrl?.("https://www.example.com/x?page=2&a=1", 4)).toBe("https://www.example.com/x?page=4&a=1");
    expect(ADAPTER_REGISTRY["imobiliare-feed"]?.wholeFeed).toBe(true);
  });
});
