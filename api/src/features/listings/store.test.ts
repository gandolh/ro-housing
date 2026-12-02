import { beforeEach, describe, expect, it } from "vitest";

process.env.RO_HOUSING_DB = ":memory:";
const { db } = await import("../../db/index.ts");
const { listListings, markMissingGone, upsertListing } = await import("./store.ts");

interface Stored {
  source_uid: string;
  first_seen: number;
  last_seen: number;
  price_eur: number | null;
  gone_at: number | null;
  card_text: string | null;
}

const stored = (uid: string, source = "storia") =>
  db.prepare("SELECT * FROM listings WHERE source_id = ? AND source_uid = ?").get(source, uid) as Stored;

const history = (uid: string) =>
  db
    .prepare(
      `SELECT observed_at, price_eur FROM price_history
       WHERE listing_id = (SELECT id FROM listings WHERE source_id = 'storia' AND source_uid = ?)
       ORDER BY observed_at`,
    )
    .all(uid);

const flat = (uid: string, priceEur: number | null = 90000, text: string | null = "2 camere, Fabric") => ({
  sourceUid: uid,
  url: `https://www.storia.ro/ro/oferta/${uid}`,
  title: `Flat ${uid}`,
  priceEur,
  text,
  raw: { snippet: text },
});

describe("upsertListing", () => {
  beforeEach(() => {
    db.exec("DELETE FROM price_history; DELETE FROM listings;");
  });

  it("inserts a new listing with its card text and one price point", () => {
    expect(upsertListing("storia", flat("a"), 1000)).toEqual({ inserted: true, priceChanged: false });
    expect(stored("a")).toMatchObject({
      first_seen: 1000,
      last_seen: 1000,
      card_text: "2 camere, Fabric",
      gone_at: null,
    });
    expect(history("a")).toEqual([{ observed_at: 1000, price_eur: 90000 }]);
  });

  it("keeps first_seen and adds no price point when the price is the same", () => {
    upsertListing("storia", flat("a"), 1000);
    expect(upsertListing("storia", flat("a"), 2000)).toEqual({ inserted: false, priceChanged: false });
    expect(stored("a")).toMatchObject({ first_seen: 1000, last_seen: 2000 });
    expect(history("a")).toEqual([{ observed_at: 1000, price_eur: 90000 }]);
  });

  it("adds one price point per change, a price that went missing included", () => {
    upsertListing("storia", flat("a"), 1000);
    expect(upsertListing("storia", flat("a", 85000), 2000)).toEqual({ inserted: false, priceChanged: true });
    expect(upsertListing("storia", flat("a", 85000), 3000).priceChanged).toBe(false);
    expect(upsertListing("storia", flat("a", null), 4000).priceChanged).toBe(true);
    expect(history("a")).toEqual([
      { observed_at: 1000, price_eur: 90000 },
      { observed_at: 2000, price_eur: 85000 },
      { observed_at: 4000, price_eur: null },
    ]);
  });

  it("replaces the card text and the fields with what was seen last", () => {
    upsertListing("storia", flat("a"), 1000);
    upsertListing("storia", { sourceUid: "a", url: "https://www.storia.ro/ro/oferta/a", priceEur: 90000 }, 2000);
    expect(stored("a")).toMatchObject({ card_text: null, price_eur: 90000 });
  });

  it("clears gone_at when a gone listing is seen again", () => {
    upsertListing("storia", flat("a"), 1000);
    db.prepare("UPDATE listings SET gone_at = 1500").run();
    upsertListing("storia", flat("a"), 2000);
    expect(stored("a").gone_at).toBeNull();
  });
});

describe("markMissingGone", () => {
  beforeEach(() => {
    db.exec("DELETE FROM price_history; DELETE FROM listings;");
  });

  it("marks only this source's listings missing from the run, and keeps an earlier mark", () => {
    upsertListing("storia", flat("seen"), 1000);
    upsertListing("storia", flat("missing"), 1000);
    upsertListing("storia", flat("long-gone"), 1000);
    upsertListing("foxfort", flat("other-site"), 1000);
    db.prepare("UPDATE listings SET gone_at = 500 WHERE source_uid = 'long-gone'").run();

    expect(markMissingGone("storia", ["seen"], 2000)).toBe(1);
    expect(stored("seen").gone_at).toBeNull();
    expect(stored("missing").gone_at).toBe(2000);
    expect(stored("long-gone").gone_at).toBe(500);
    expect(stored("other-site", "foxfort").gone_at).toBeNull();
    expect(markMissingGone("storia", ["seen"], 3000)).toBe(0);
  });

  it("deletes nothing", () => {
    upsertListing("storia", flat("a"), 1000);
    markMissingGone("storia", [], 2000);
    expect(db.prepare("SELECT COUNT(*) AS n FROM listings").get()).toEqual({ n: 1 });
    expect(history("a")).toHaveLength(1);
  });
});

describe("listListings", () => {
  interface Seed {
    uid: string;
    title: string | null;
    price: number | null;
    rooms: number | null;
    sqm: number | null;
    text?: string | null;
    location?: string | null;
    source?: string;
    at?: number;
  }

  const seed = (rows: Seed[]) => {
    db.exec("DELETE FROM price_history; DELETE FROM listings;");
    for (const r of rows) {
      upsertListing(
        r.source ?? "storia",
        {
          sourceUid: r.uid,
          url: `https://example.test/${r.uid}`,
          title: r.title,
          priceEur: r.price,
          rooms: r.rooms,
          sqm: r.sqm,
          location: r.location ?? null,
          text: r.text ?? null,
        },
        r.at ?? 1000,
      );
    }
  };
  const uids = (query: Partial<Parameters<typeof listListings>[0]> = {}) =>
    listListings({ rooms: [], sort: "newest", ...query }).map((l) => l.source_uid);

  const SAMPLE: Seed[] = [
    { uid: "a", title: "Apartament 2 camere Girocului", price: 90000, rooms: 2, sqm: 50, at: 1000 },
    { uid: "b", title: "Garsonieră Dâmbovița", price: 50000, rooms: 1, sqm: 25, location: "Țiglari", at: 3000 },
    {
      uid: "c",
      title: "Apartament 3 camere",
      price: 125000,
      rooms: 3,
      sqm: 60,
      text: "zona Fabric, renovat",
      at: 2000,
    },
    { uid: "d", title: "Casă 5 camere", price: 190000, rooms: 5, sqm: 100, at: 500 },
    {
      uid: "e",
      title: "Apartament fără preț",
      price: null,
      rooms: null,
      sqm: null,
      source: "imobiliare-feed",
      at: 4000,
    },
  ];

  it("lists newest first by default", () => {
    seed(SAMPLE);
    expect(uids()).toEqual(["e", "b", "c", "a", "d"]);
  });

  it("needs every word, ignoring case and accents, in the title, location or card text", () => {
    seed(SAMPLE);
    expect(uids({ q: "GIROCULUI" })).toEqual(["a"]);
    expect(uids({ q: "2 camere girocului" })).toEqual(["a"]);
    expect(uids({ q: "garsoniera dambovita" })).toEqual(["b"]);
    expect(uids({ q: "tiglari" })).toEqual(["b"]);
    expect(uids({ q: "fabric" })).toEqual(["c"]);
    expect(uids({ q: "camere fabric" })).toEqual(["c"]);
    expect(uids({ q: "girocului fabric" })).toEqual([]);
    expect(uids({ q: "   " })).toHaveLength(5);
  });

  it("drops a listing with an unknown price or rooms under a filter", () => {
    seed(SAMPLE);
    expect(uids({ maxPrice: 100000 })).toEqual(["b", "a"]);
    expect(uids({ rooms: [1, 2] })).toEqual(["b", "a"]);
    expect(uids({ rooms: [4] })).toEqual(["d"]);
    expect(uids({ rooms: [2, 3], maxPrice: 100000 })).toEqual(["a"]);
    expect(uids({ maxPrice: 100000, source: "imobiliare-feed" })).toEqual([]);
    expect(uids({ source: "imobiliare-feed" })).toEqual(["e"]);
  });

  it("leaves gone listings out", () => {
    seed(SAMPLE);
    db.prepare("UPDATE listings SET gone_at = 5000 WHERE source_uid = 'a'").run();
    expect(uids()).toEqual(["e", "b", "c", "d"]);
  });

  it("sorts by price and by price per m², unknowns last", () => {
    seed(SAMPLE);
    expect(uids({ sort: "priceAsc" })).toEqual(["b", "a", "c", "d", "e"]);
    expect(uids({ sort: "priceDesc" })).toEqual(["d", "c", "a", "b", "e"]);
    expect(uids({ sort: "ppsqmAsc" })).toEqual(["a", "d", "b", "c", "e"]);
  });
});
