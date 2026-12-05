import Database from "better-sqlite3";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ADAPTER_REGISTRY } from "../adapters/index.ts";
import { databasePath } from "../config.ts";
import { addMissingColumns, backfillCardText, dropRetiredSources } from "./migrate.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = databasePath();
const SCHEMA_PATH = join(__dirname, "schema.sql");

if (DB_PATH !== ":memory:") mkdirSync(dirname(DB_PATH), { recursive: true });
export const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(readFileSync(SCHEMA_PATH, "utf8"));
addMissingColumns(db);

export const DEFAULT_ENABLED: ReadonlySet<string> = new Set(["storia", "imobiliare-feed"]);

export function seedSources(database: Database.Database): void {
  const seed = database.prepare(
    `INSERT OR IGNORE INTO sources (id, display_name, search_url, enabled) VALUES (?, ?, ?, ?)`,
  );
  for (const a of Object.values(ADAPTER_REGISTRY)) {
    seed.run(a.id, a.displayName, a.defaultSearchUrl ?? null, DEFAULT_ENABLED.has(a.id) ? 1 : 0);
  }
}

seedSources(db);

const currentVersion = db.pragma("user_version", { simple: true }) as number;
if (currentVersion < 1) {
  const applyDefaults = db.prepare(`UPDATE sources SET enabled = 1 WHERE id = ? AND last_run_at IS NULL`);
  for (const id of DEFAULT_ENABLED) {
    applyDefaults.run(id);
  }
  db.pragma("user_version = 1");
}
if (currentVersion < 2) {
  db.transaction(() => {
    backfillCardText(db);
    db.pragma("user_version = 2");
  })();
}
if (currentVersion < 3) {
  db.transaction(() => {
    dropRetiredSources(db);
    db.pragma("user_version = 3");
  })();
}
