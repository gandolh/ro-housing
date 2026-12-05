import { db } from "../../db/index.ts";

export interface SourceRow {
  id: string;
  display_name: string;
  last_run_at: number | null;
  last_run_ok: number | null;
  last_run_count: number | null;
}

export function listSources(): SourceRow[] {
  return db.prepare(`SELECT * FROM sources ORDER BY id`).all() as SourceRow[];
}

export function upsertSource(id: string, displayName: string): void {
  db.prepare(
    `INSERT INTO sources (id, display_name) VALUES (?, ?)
     ON CONFLICT(id) DO UPDATE SET display_name = excluded.display_name`,
  ).run(id, displayName);
}

export function markSourceRun(id: string, ok: boolean, count: number | null = null, now: number = Date.now()): void {
  db.prepare(`UPDATE sources SET last_run_at = ?, last_run_ok = ?, last_run_count = ? WHERE id = ?`).run(
    now,
    ok ? 1 : 0,
    ok ? count : null,
    id,
  );
}
