import Database from "better-sqlite3";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ADAPTER_REGISTRY } from "../adapters/index.ts";
import { databasePath } from "../config.ts";
import { addMissingColumns } from "./migrate.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
/** `RO_HOUSING_DB`, else `data/ro-housing.db` at the repo root (config.ts). */
const DB_PATH = databasePath();
const SCHEMA_PATH = join(__dirname, "schema.sql");

if (DB_PATH !== ":memory:") mkdirSync(dirname(DB_PATH), { recursive: true });
export const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(readFileSync(SCHEMA_PATH, "utf8"));
addMissingColumns(db);

/** The sources a new database starts with ticked. imobiliare.ro's search is
 *  left out: it has answered 403 since 2026-10-16, and its RSS feed is what
 *  works for imobiliare now. */
export const DEFAULT_ENABLED: ReadonlySet<string> = new Set(["storia", "imobiliare-feed"]);

/** Inserts a row for every registered source with the defaults. INSERT OR
 *  IGNORE: a source already in the database keeps the user's URL and tick box;
 *  only a source new to it gets the defaults. */
export function seedSources(database: Database.Database): void {
  const seed = database.prepare(
    `INSERT OR IGNORE INTO sources (id, display_name, search_url, enabled) VALUES (?, ?, ?, ?)`,
  );
  for (const a of Object.values(ADAPTER_REGISTRY)) {
    seed.run(a.id, a.displayName, a.defaultSearchUrl ?? null, DEFAULT_ENABLED.has(a.id) ? 1 : 0);
  }
}

seedSources(db);

// One-shot migration: DBs from before the per-source `enabled` flag existed
// were seeded with enabled=0 for every source. Bump PRAGMA user_version and
// apply current defaults to rows that have never been touched (last_run_at IS
// NULL). Rows the user has actually run keep their setting.
const currentVersion = db.pragma("user_version", { simple: true }) as number;
if (currentVersion < 1) {
  const applyDefaults = db.prepare(`UPDATE sources SET enabled = 1 WHERE id = ? AND last_run_at IS NULL`);
  for (const id of DEFAULT_ENABLED) {
    applyDefaults.run(id);
  }
  db.pragma("user_version = 1");
}
