import Database from "better-sqlite3";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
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

const currentVersion = db.pragma("user_version", { simple: true }) as number;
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
