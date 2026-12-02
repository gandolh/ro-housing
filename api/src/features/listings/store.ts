import { db } from "../../db/index.ts";

export interface ListingRow {
  id: number;
  source_id: string;
  source_uid: string;
  url: string;
  title: string | null;
  price_eur: number | null;
  price_plus_vat: number | null;
  rooms: number | null;
  sqm: number | null;
  location: string | null;
  first_seen: number;
  last_seen: number;
  raw_json: string | null;
  gone_at: number | null;
  card_text: string | null;
}

export interface ListingInput {
  sourceUid: string;
  url: string;
  title?: string | null;
  priceEur?: number | null;
  pricePlusVat?: boolean | null;
  rooms?: number | null;
  sqm?: number | null;
  location?: string | null;
  text?: string | null;
  raw?: Record<string, unknown> | null;
}

export interface UpsertOutcome {
  inserted: boolean;
  priceChanged: boolean;
}

const findListingStmt = db.prepare(`SELECT id FROM listings WHERE source_id = ? AND source_uid = ?`);

const upsertListingStmt = db.prepare(`
  INSERT INTO listings (source_id, source_uid, url, title, price_eur, price_plus_vat, rooms, sqm, location, first_seen, last_seen, raw_json, card_text)
  VALUES (@source_id, @source_uid, @url, @title, @price_eur, @price_plus_vat, @rooms, @sqm, @location, @now, @now, @raw_json, @card_text)
  ON CONFLICT(source_id, source_uid) DO UPDATE SET
    url = excluded.url,
    title = excluded.title,
    price_eur = excluded.price_eur,
    price_plus_vat = excluded.price_plus_vat,
    rooms = excluded.rooms,
    sqm = excluded.sqm,
    location = excluded.location,
    last_seen = excluded.last_seen,
    raw_json = excluded.raw_json,
    card_text = excluded.card_text,
    gone_at = NULL
  RETURNING id
`);

const latestPriceStmt = db.prepare(`
  SELECT price_eur FROM price_history WHERE listing_id = ? ORDER BY observed_at DESC LIMIT 1
`);

const insertPriceHistoryStmt = db.prepare(`
  INSERT OR IGNORE INTO price_history (listing_id, observed_at, price_eur)
  VALUES (?, ?, ?)
`);

export function upsertListing(sourceId: string, listing: ListingInput, now: number): UpsertOutcome {
  const existed = findListingStmt.get(sourceId, listing.sourceUid) !== undefined;
  const price = listing.priceEur ?? null;
  const row = upsertListingStmt.get({
    source_id: sourceId,
    source_uid: listing.sourceUid,
    url: listing.url,
    title: listing.title ?? null,
    price_eur: price,
    price_plus_vat: listing.pricePlusVat == null ? null : Number(listing.pricePlusVat),
    rooms: listing.rooms ?? null,
    sqm: listing.sqm ?? null,
    location: listing.location ?? null,
    now,
    raw_json: listing.raw == null ? null : JSON.stringify(listing.raw),
    card_text: listing.text ?? null,
  }) as { id: number };
  const latest = latestPriceStmt.get(row.id) as { price_eur: number | null } | undefined;
  const differs = latest === undefined || latest.price_eur !== price;
  const recorded = differs && insertPriceHistoryStmt.run(row.id, now, price).changes > 0;
  return { inserted: !existed, priceChanged: existed && recorded };
}

const markGoneStmt = db.prepare(`
  UPDATE listings SET gone_at = @now
  WHERE source_id = @source_id
    AND gone_at IS NULL
    AND source_uid NOT IN (SELECT value FROM json_each(@seen))
`);

export function markMissingGone(sourceId: string, seenUids: readonly string[], now: number): number {
  return markGoneStmt.run({ source_id: sourceId, seen: JSON.stringify(seenUids), now }).changes;
}

export interface ListingWithHistory extends ListingRow {
  history: { observed_at: number; price_eur: number | null }[];
}

export function listListings(opts: {
  sort: "price" | "sqm" | "firstSeen" | "lastSeen";
  order: "asc" | "desc";
  source?: string;
}): ListingWithHistory[] {
  const sortCol = {
    price: "price_eur",
    sqm: "sqm",
    firstSeen: "first_seen",
    lastSeen: "last_seen",
  }[opts.sort];
  const where = opts.source ? `WHERE source_id = ?` : "";
  const params = opts.source ? [opts.source] : [];
  const rows = db
    .prepare(`SELECT * FROM listings ${where} ORDER BY ${sortCol} ${opts.order === "asc" ? "ASC" : "DESC"} NULLS LAST`)
    .all(...params) as ListingRow[];
  const historyStmt = db.prepare(
    `SELECT observed_at, price_eur FROM price_history WHERE listing_id = ? ORDER BY observed_at ASC`,
  );
  return rows.map((r) => ({
    ...r,
    history: historyStmt.all(r.id) as {
      observed_at: number;
      price_eur: number | null;
    }[],
  }));
}
