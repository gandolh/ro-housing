import type Database from "better-sqlite3";

const ADDED_COLUMNS: { table: string; column: string; type: string }[] = [
  { table: "listings", column: "price_plus_vat", type: "INTEGER" },
  { table: "saved", column: "price_plus_vat", type: "INTEGER" },
  { table: "sources", column: "last_run_count", type: "INTEGER" },
];

export function addMissingColumns(db: Database.Database): void {
  for (const { table, column, type } of ADDED_COLUMNS) {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!columns.some((c) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
    }
  }
}
