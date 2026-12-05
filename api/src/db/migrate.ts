import type Database from "better-sqlite3";

const ADDED_COLUMNS: { table: string; column: string; type: string }[] = [
  { table: "listings", column: "price_plus_vat", type: "INTEGER" },
  { table: "saved", column: "price_plus_vat", type: "INTEGER" },
  { table: "sources", column: "last_run_count", type: "INTEGER" },
  { table: "listings", column: "gone_at", type: "INTEGER" },
  { table: "listings", column: "card_text", type: "TEXT" },
  { table: "listings", column: "starred_at", type: "INTEGER" },
];

export function addMissingColumns(db: Database.Database): void {
  for (const { table, column, type } of ADDED_COLUMNS) {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!columns.some((c) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
    }
  }
}

export function backfillCardText(db: Database.Database): number {
  return db
    .prepare(
      `UPDATE listings
       SET card_text = substr(json_extract(raw_json, '$.snippet'), 1, 1000)
       WHERE card_text IS NULL
         AND CASE WHEN json_valid(raw_json) THEN json_type(raw_json, '$.snippet') = 'text' ELSE 0 END`,
    )
    .run().changes;
}

const RETIRED_SOURCES: readonly string[] = ["imobiliare", "hitchmosher"];

export function dropRetiredSources(db: Database.Database): { listings: number; sources: number } {
  const marks = RETIRED_SOURCES.map(() => "?").join(", ");
  const listings = db.prepare(`DELETE FROM listings WHERE source_id IN (${marks})`).run(...RETIRED_SOURCES).changes;
  const sources = db.prepare(`DELETE FROM sources WHERE id IN (${marks})`).run(...RETIRED_SOURCES).changes;
  return { listings, sources };
}
