import { parseArgs } from "node:util";
import { z } from "zod";
import type { Adapter, ScrapedListing } from "../adapters/types.ts";
import { ConfigError, type RefreshConfig } from "../config.ts";
import { postRun, type ImportResult, type ImportRun, type Server } from "./post.ts";

export const EXIT = { ok: 0, problem: 1, usage: 2, server: 3, stopped: 130 } as const;

export const MAX_PAGES = 10;
export const PAGE_PAUSE_MS = 2_000;

const FIRST_TIMEOUT_MS = 90_000;
const TIMEOUT_MS = 30_000;
const MAX_ERROR_LENGTH = 1_000;
const EMPTY_NOTE = "0 listings: the search URL or the page may have changed";

const USAGE = [
  "usage: npm run refresh [-- [--source <id>] [--dry-run | --from <file>]]",
  "  --source <id>   run one source of scraper/src/scrape/sources.json",
  "  --dry-run       scrape and print each source's run as JSON lines; import nothing",
  "  --from <file>   import a file that --dry-run wrote; scrape nothing",
  "Settings: RO_HOUSING_URL and RO_HOUSING_IMPORT_TOKEN, from the environment or ~/.config/ro-housing/env.",
  "docs/refresh.md has the rest.",
].join("\n");

class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageError";
  }
}

interface SourceEntry {
  id: string;
  url: string;
}

interface ImportListing extends Omit<ScrapedListing, "raw"> {
  text: string | null;
  raw: Record<string, unknown>;
}

const sourcesSchema = z.array(z.strictObject({ id: z.string().min(1), url: z.string() }));

const runLineSchema = z.object({
  source: z.object({ id: z.string(), displayName: z.string() }),
  ok: z.boolean(),
  complete: z.boolean(),
  error: z.string().optional(),
  listings: z.array(z.unknown()),
});

interface RefreshArgs {
  source: string | undefined;
  dryRun: boolean;
  from: string | undefined;
  help: boolean;
}

export interface RefreshDeps {
  registry: Readonly<Record<string, Adapter>>;
  readSources: () => string;
  readRunFile: (path: string) => string;
  settings: () => RefreshConfig;
  signal: AbortSignal;
  out: (line: string) => void;
  err: (line: string) => void;
  fetch?: typeof fetch;
  pause?: (ms: number, signal: AbortSignal) => Promise<void>;
}

type Outcome =
  | { status: "ok"; count: number; result?: ImportResult }
  | { status: "empty" }
  | { status: "failed"; message: string }
  | { status: "refused"; message: string };

const messageOf = (err: unknown): string => (err instanceof Error ? err.message : String(err));

const firstLine = (text: string): string => text.split("\n", 1)[0]?.trim() ?? "";

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;

function isWebUrl(url: string): boolean {
  if (!URL.canParse(url)) return false;
  const { protocol } = new URL(url);
  return protocol === "http:" || protocol === "https:";
}

function parseRefreshArgs(argv: readonly string[]): RefreshArgs {
  let values;
  try {
    ({ values } = parseArgs({
      args: [...argv],
      options: {
        source: { type: "string" },
        "dry-run": { type: "boolean" },
        from: { type: "string" },
        help: { type: "boolean", short: "h" },
      },
      strict: true,
      allowPositionals: false,
    }));
  } catch (err) {
    throw new UsageError(messageOf(err));
  }
  if (values["dry-run"] === true && values.from !== undefined) {
    throw new UsageError("--dry-run and --from are the two halves of a run: give one of them.");
  }
  return {
    source: values.source,
    dryRun: values["dry-run"] === true,
    from: values.from,
    help: values.help === true,
  };
}

export function parseSources(text: string, registry: Readonly<Record<string, Adapter>>): SourceEntry[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new UsageError(`sources.json is not JSON: ${messageOf(err)}`);
  }
  const parsed = sourcesSchema.safeParse(data);
  if (!parsed.success) {
    throw new UsageError(`sources.json must be a list of { "id": "<adapter id>", "url": "<search URL>" }.`);
  }
  const seen = new Set<string>();
  for (const { id, url } of parsed.data) {
    if (!Object.hasOwn(registry, id)) {
      throw new UsageError(`sources.json names "${id}", which has no adapter in scraper/src/adapters/index.ts.`);
    }
    if (seen.has(id)) throw new UsageError(`sources.json names "${id}" twice.`);
    if (!isWebUrl(url)) throw new UsageError(`sources.json: the URL for "${id}" is not an http or https link.`);
    seen.add(id);
  }
  return parsed.data;
}

function parseRunFile(text: string, name: string): ImportRun[] {
  const runs: ImportRun[] = [];
  for (const [index, line] of text.split("\n").entries()) {
    if (line.trim() === "") continue;
    let data: unknown;
    try {
      data = JSON.parse(line);
    } catch (err) {
      throw new UsageError(`${name}, line ${index + 1}: not JSON (${messageOf(err)}).`);
    }
    const parsed = runLineSchema.safeParse(data);
    if (!parsed.success) {
      throw new UsageError(`${name}, line ${index + 1}: not a source's run as --dry-run writes it.`);
    }
    runs.push(parsed.data);
  }
  if (runs.length === 0) throw new UsageError(`${name} holds no runs.`);
  return runs;
}

function toImportListing({ raw, ...fields }: ScrapedListing): ImportListing {
  return { ...fields, text: typeof raw.snippet === "string" ? raw.snippet : null, raw };
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

interface Read {
  rows: ScrapedListing[];
  complete: boolean;
}

async function readSearch(
  adapter: Adapter,
  searchUrl: string,
  signal: AbortSignal,
  pause: (ms: number, signal: AbortSignal) => Promise<void>,
): Promise<Read> {
  const first = await adapter.scrape(searchUrl, signal);
  if (adapter.wholeFeed === true) return { rows: first, complete: true };
  const { pageUrl } = adapter;
  if (pageUrl === undefined || first.length === 0) return { rows: first, complete: false };

  const rows = [...first];
  const seen = new Set(first.map((row) => row.sourceUid));
  for (let page = 2; page <= MAX_PAGES; page++) {
    let found: ScrapedListing[];
    try {
      await pause(PAGE_PAUSE_MS, signal);
      found = await adapter.scrape(pageUrl.call(adapter, searchUrl, page), signal);
    } catch {
      signal.throwIfAborted();
      return { rows, complete: false };
    }
    const fresh = found.filter((row) => !seen.has(row.sourceUid));
    if (fresh.length === 0) return { rows, complete: true };
    for (const row of fresh) {
      seen.add(row.sourceUid);
      rows.push(row);
    }
  }
  return { rows, complete: false };
}

async function* scrapeRuns(
  jobs: readonly { entry: SourceEntry; adapter: Adapter }[],
  signal: AbortSignal,
  pause: (ms: number, signal: AbortSignal) => Promise<void>,
): AsyncGenerator<ImportRun> {
  for (const { entry, adapter } of jobs) {
    signal.throwIfAborted();
    const source = { id: entry.id, displayName: adapter.displayName };
    let run: ImportRun;
    try {
      const { rows, complete } = await readSearch(adapter, entry.url, signal, pause);
      run = { source, ok: true, complete, listings: rows.map(toImportListing) };
    } catch (err) {
      signal.throwIfAborted();
      run = { source, ok: false, complete: false, error: messageOf(err).slice(0, MAX_ERROR_LENGTH), listings: [] };
    }
    yield run;
  }
}

async function* fileRuns(runs: readonly ImportRun[]): AsyncGenerator<ImportRun> {
  for (const run of runs) yield run;
}

function outcomeOf(run: ImportRun, result?: ImportResult): Outcome {
  if (!run.ok) return { status: "failed", message: run.error ?? "the scrape failed" };
  if (run.listings.length === 0) return { status: "empty" };
  return { status: "ok", count: run.listings.length, ...(result ? { result } : {}) };
}

function lineParts(outcome: Outcome): [label: string, detail: string] {
  switch (outcome.status) {
    case "ok": {
      const r = outcome.result;
      if (!r) return ["ok", plural(outcome.count, "listing")];
      const skipped = r.skipped > 0 ? `, ${r.skipped} skipped` : "";
      return [
        "ok",
        `${plural(outcome.count, "listing")}, ${r.inserted} new, ${plural(r.priceChanges, "price change")}, ${r.gone} gone${skipped}`,
      ];
    }
    case "empty":
      return ["EMPTY", EMPTY_NOTE];
    case "failed":
      return ["FAILED", firstLine(outcome.message)];
    case "refused":
      return ["REFUSED", `the server refused the batch: ${firstLine(outcome.message)}`];
  }
}

interface Plan {
  dryRun: boolean;
  server: Server | undefined;
  runs: AsyncGenerator<ImportRun>;
  width: number;
}

function plan(args: RefreshArgs, deps: RefreshDeps): Plan {
  let server: Server | undefined;
  if (!args.dryRun) {
    const settings = deps.settings();
    if (settings.token === undefined) {
      throw new ConfigError(
        `RO_HOUSING_IMPORT_TOKEN is not set: put it in ${settings.settingsFile} or the environment (docs/refresh.md).`,
      );
    }
    server = { url: settings.url, token: settings.token, settingsFile: settings.settingsFile };
  }

  let names: string[];
  let runs: AsyncGenerator<ImportRun>;
  if (args.from !== undefined) {
    let text: string;
    try {
      text = deps.readRunFile(args.from);
    } catch (err) {
      throw new UsageError(`Cannot read ${args.from}: ${(err as NodeJS.ErrnoException).code ?? messageOf(err)}.`);
    }
    let fromFile = parseRunFile(text, args.from);
    if (args.source !== undefined) {
      const only = args.source;
      fromFile = fromFile.filter((run) => run.source.id === only);
      if (fromFile.length === 0) throw new UsageError(`--source ${only}: ${args.from} holds no run for it.`);
    }
    names = fromFile.map((run) => run.source.displayName);
    runs = fileRuns(fromFile);
  } else {
    let text: string;
    try {
      text = deps.readSources();
    } catch (err) {
      throw new UsageError(`Cannot read sources.json: ${(err as NodeJS.ErrnoException).code ?? messageOf(err)}.`);
    }
    let sources = parseSources(text, deps.registry);
    if (args.source !== undefined) {
      const only = args.source;
      sources = sources.filter((s) => s.id === only);
      if (sources.length === 0) {
        throw new UsageError(`--source ${only}: sources.json has no such source.`);
      }
    }
    const jobs = sources.flatMap((entry) => {
      const adapter = deps.registry[entry.id];
      return adapter ? [{ entry, adapter }] : [];
    });
    if (jobs.length === 0) throw new UsageError("sources.json lists no source.");
    names = jobs.map((job) => job.adapter.displayName);
    runs = scrapeRuns(jobs, deps.signal, deps.pause ?? sleep);
  }

  return { dryRun: args.dryRun, server, runs, width: Math.max(...names.map((n) => n.length)) + 3 };
}

async function execute(p: Plan, deps: RefreshDeps): Promise<number> {
  const say = p.dryRun ? deps.err : deps.out;
  const tally = { ok: 0, empty: 0, failed: 0 };
  let first = true;
  for await (const run of p.runs) {
    let outcome: Outcome;
    if (p.server === undefined) {
      deps.out(JSON.stringify(run));
      outcome = outcomeOf(run);
    } else {
      const timeoutMs = first ? FIRST_TIMEOUT_MS : TIMEOUT_MS;
      const posted = await postRun(p.server, run, timeoutMs, deps.signal, deps.fetch ?? fetch);
      first = false;
      if (posted.kind === "stop") {
        deps.err(posted.message);
        deps.err(`Stopped at ${run.source.displayName}: it and the sources after it were not imported.`);
        return EXIT.server;
      }
      outcome =
        posted.kind === "refused" ? { status: "refused", message: posted.message } : outcomeOf(run, posted.result);
    }
    if (outcome.status === "ok") tally.ok++;
    else if (outcome.status === "empty") tally.empty++;
    else tally.failed++;
    const [label, detail] = lineParts(outcome);
    say(`${run.source.displayName.padEnd(p.width)}${label.padEnd(8)}${detail}`);
  }
  say(`${tally.ok} ok, ${tally.empty} empty, ${tally.failed} failed.`);
  return tally.empty + tally.failed > 0 ? EXIT.problem : EXIT.ok;
}

export async function refresh(argv: readonly string[], deps: RefreshDeps): Promise<number> {
  let p: Plan;
  try {
    const args = parseRefreshArgs(argv);
    if (args.help) {
      deps.out(USAGE);
      return EXIT.ok;
    }
    p = plan(args, deps);
  } catch (err) {
    if (!(err instanceof UsageError) && !(err instanceof ConfigError)) throw err;
    deps.err(err.message);
    if (err instanceof UsageError) deps.err(USAGE);
    return EXIT.usage;
  }

  try {
    return await execute(p, deps);
  } catch (err) {
    if (!deps.signal.aborted) throw err;
    deps.err("Stopped: the source in progress was not imported, and nothing after it ran.");
    return EXIT.stopped;
  }
}
