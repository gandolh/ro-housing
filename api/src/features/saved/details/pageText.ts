import * as cheerio from "cheerio";
import { cleanText } from "../../../lib/normalize.ts";
import { textLines } from "./extract.ts";

const MAX_JSON = 6_000;
const MAX_VISIBLE = 12_000;

export function pageText(html: string, url: string): string {
  const $ = cheerio.load(html);
  const parts = [`URL: ${url}`];
  const title = cleanText($("title").first().text());
  if (title) parts.push(`Title: ${title}`);

  const tags: string[] = [];
  $('meta[property^="og:"], meta[name="description"], meta[property="description"]').each((_, el) => {
    const key = $(el).attr("property") ?? $(el).attr("name");
    const content = cleanText($(el).attr("content"));
    if (key && content) tags.push(`${key}: ${content}`);
  });
  if (tags.length) parts.push(tags.join("\n"));

  $('script[type="application/ld+json"], script#__NEXT_DATA__').each((_, el) => {
    const json = $(el).text().trim();
    if (json) parts.push(`${$(el).attr("id") ?? "JSON-LD"}:\n${json.slice(0, MAX_JSON)}`);
  });

  const visible = textLines($).lines.join("\n").slice(0, MAX_VISIBLE);
  if (visible) parts.push(`Page text:\n${visible}`);
  return parts.join("\n\n");
}

export const PAGE_TEXT_TTL_MS = 60 * 60_000;
const MAX_PAGES = 50;

export class PageTextCache {
  private readonly pages = new Map<string, { text: string; at: number }>();

  private readonly ttlMs: number;
  private readonly now: () => number;

  constructor(ttlMs = PAGE_TEXT_TTL_MS, now: () => number = Date.now) {
    this.ttlMs = ttlMs;
    this.now = now;
  }

  set(url: string, text: string): void {
    this.pages.delete(url);
    this.pages.set(url, { text, at: this.now() });
    while (this.pages.size > MAX_PAGES) {
      const oldest = this.pages.keys().next().value;
      if (oldest === undefined) break;
      this.pages.delete(oldest);
    }
  }

  get(url: string): string | undefined {
    const page = this.pages.get(url);
    if (!page) return undefined;
    if (this.now() - page.at > this.ttlMs) {
      this.pages.delete(url);
      return undefined;
    }
    return page.text;
  }
}

export const pageTexts = new PageTextCache();
