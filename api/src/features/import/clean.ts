import type { ListingInput } from "../listings/index.ts";
import type { ImportListing } from "./schema.ts";

function isWebUrl(url: string): boolean {
  if (!URL.canParse(url)) return false;
  const { protocol } = new URL(url);
  return protocol === "http:" || protocol === "https:";
}

function within(n: number | null | undefined, lo: number, hi: number): number | null {
  return n != null && Number.isFinite(n) && n >= lo && n <= hi ? n : null;
}

function cut(text: string | null | undefined, max: number): string | null {
  const trimmed = text?.trim();
  if (!trimmed) return null;
  const head = trimmed.slice(0, max);
  return /[\uD800-\uDBFF]$/.test(head) ? head.slice(0, -1) : head;
}

export function cleanListing(listing: ImportListing): ListingInput | undefined {
  if (listing.sourceUid === "" || !isWebUrl(listing.url)) return undefined;
  const priceEur = within(listing.priceEur, 1_000, 10_000_000);
  const rooms = within(listing.rooms, 1, 20);
  return {
    sourceUid: listing.sourceUid,
    url: listing.url,
    title: cut(listing.title, 300),
    priceEur: priceEur === null ? null : Math.round(priceEur),
    pricePlusVat: listing.pricePlusVat ?? null,
    rooms: rooms !== null && Number.isInteger(rooms) ? rooms : null,
    sqm: within(listing.sqm, 5, 2_000),
    location: cut(listing.location, 200),
    text: cut(listing.text, 1_000),
    raw: listing.raw ?? null,
  };
}
