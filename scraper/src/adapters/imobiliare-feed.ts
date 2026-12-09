import * as cheerio from "cheerio";
import { cleanText } from "../lib/normalize.ts";
import type { Adapter, ScrapedListing } from "./types.ts";

export const FEED_URL = "https://www.imobiliare.ro/rss-listings.xml";

const USER_AGENT = "ro-housing (a personal flat search reading the public RSS feed)";

const FLAT_FOR_SALE_IN_TIMISOARA =
  /^\/oferta\/(?:apartament|garsoniera|penthouse)-de-vanzare-timisoara-(?:[a-z0-9-]*-)?(\d+)$/;

export function parseFeed(xml: string): ScrapedListing[] {
  const $ = cheerio.load(xml, { xml: true });
  const out: ScrapedListing[] = [];
  const seen = new Set<string>();
  $("item").each((_, item) => {
    const link = cleanText($(item).children("link").first().text());
    if (!link) return;
    let url: URL;
    try {
      url = new URL(link);
    } catch {
      return;
    }
    if (url.protocol !== "https:" || url.hostname !== "www.imobiliare.ro") return;
    const id = FLAT_FOR_SALE_IN_TIMISOARA.exec(url.pathname)?.[1];
    if (!id || seen.has(id)) return;
    seen.add(id);
    const title = cleanText($(item).children("title").first().text());
    const pubDate = cleanText($(item).children("pubDate").first().text());
    out.push({
      sourceUid: id,
      url: url.toString(),
      ...(title ? { title } : {}),
      raw: { link, title: title ?? null, pubDate: pubDate ?? null },
    });
  });
  return out;
}

export const imobiliareFeedAdapter: Adapter = {
  id: "imobiliare-feed",
  displayName: "imobiliare.ro (RSS)",
  defaultSearchUrl: FEED_URL,
  wholeFeed: true,
  async scrape(searchUrl, signal) {
    if (searchUrl.trim() !== FEED_URL) {
      throw new Error(`this source only reads ${FEED_URL}`);
    }
    const res = await fetch(FEED_URL, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/rss+xml, application/xml, text/xml;q=0.9",
      },
      signal: signal ? AbortSignal.any([AbortSignal.timeout(30_000), signal]) : AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${FEED_URL}`);
    const xml = await res.text();
    if (!/<rss[\s>]/.test(xml.slice(0, 2_000))) {
      throw new Error("the feed answered with something that is not RSS (a bot check?)");
    }
    return parseFeed(xml);
  },
};
