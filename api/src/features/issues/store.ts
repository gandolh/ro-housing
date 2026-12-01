import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const MAX_ISSUES = 10;

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .split(/\s+/)
      .slice(0, 6)
      .join("-")
      .replace(/[^a-z0-9-]/g, "")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "issue"
  );
}

export interface IssueStore {
  count(): number;
  add(body: string, now: Date): string;
}

export function createIssueStore(dir: string): IssueStore {
  mkdirSync(dir, { recursive: true });
  return {
    count: () => readdirSync(dir).filter((f) => f.endsWith(".md")).length,
    add(body, now) {
      const id = `${now.getTime()}-${slugify(body)}`;
      const content = `---\nid: ${id}\ncreatedAt: ${now.toISOString()}\n---\n\n${body}\n`;
      writeFileSync(join(dir, `${id}.md`), content, { flag: "wx" });
      return id;
    },
  };
}
