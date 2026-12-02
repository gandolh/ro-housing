import type { Source } from "../api.ts";
import { searchToQuery, type Search } from "./search.ts";

const pad = (n: number): string => String(n).padStart(2, "0");

export function fmtStamp(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function sourceLine(source: Source, at: number): string {
  if (source.lastRunOk === false) return `- ${source.displayName}: failed, ${fmtStamp(at)}`;
  const count = source.lastRunCount ?? 0;
  return `- ${source.displayName}: ok, ${count} ${count === 1 ? "listing" : "listings"}, ${fmtStamp(at)}`;
}

export function buildRefreshPrompt(search: Search, sources: Source[], origin: string, base: string): string {
  const words = search.q.trim();
  const sourceName = sources.find((s) => s.id === search.source)?.displayName ?? search.source;
  const mine = [
    `words ${words === "" ? "none" : `"${words}"`}`,
    `rooms ${search.rooms.length === 0 ? "any" : search.rooms.map((r) => (r === "4" ? "4+" : r)).join(", ")}`,
    `max price ${search.maxPrice === "" ? "any" : `${search.maxPrice} €`}`,
    `source ${search.source === "" ? "all" : sourceName}`,
  ].join("; ");

  const ran = sources.flatMap((s) => (s.lastRunAt === null ? [] : [{ source: s, at: s.lastRunAt }]));
  const lines = [
    "Refresh ro-housing's listings. Work in my ro-housing checkout and follow docs/refresh.md.",
    "",
    `My search: ${mine}.`,
    `Results: ${origin}${base}${searchToQuery({ ...search, starred: false })}`,
  ];
  if (ran.length === 0) {
    lines.push("Last refresh: never.");
  } else {
    lines.push(`Last refresh: ${fmtStamp(Math.max(...ran.map((r) => r.at)))}.`, "Sources on their last run:");
    for (const r of ran) lines.push(sourceLine(r.source, r.at));
  }
  lines.push("npm run refresh reads RO_HOUSING_URL and RO_HOUSING_IMPORT_TOKEN from ~/.config/ro-housing/env.");
  return lines.join("\n");
}
