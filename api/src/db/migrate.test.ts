import Database from "better-sqlite3";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { addMissingColumns, backfillCardText, dropRetiredSources } from "./migrate.ts";

const here = dirname(fileURLToPath(import.meta.url));
const SCHEMA = readFileSync(join(here, "schema.sql"), "utf8");

const OLD_SCHEMA = SCHEMA.split("\n")
  .filter((line) => !line.includes("price_plus_vat"))
  .join("\n");
const OLD_TABLES = `${OLD_SCHEMA}
  INSERT INTO sources (id, display_name) VALUES ('storia', 'storia.ro');
  INSERT INTO listings (source_id, source_uid, url, price_eur, first_seen, last_seen)
    VALUES ('storia', 'x', 'https://www.storia.ro/ro/oferta/x', 92033, 1, 1);
`;

const columns = (db: Database.Database, table: string) =>
  (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);

describe("addMissingColumns", () => {
  it("adds last_run_count to the sources of an old database", () => {
    const db = new Database(":memory:");
    db.exec(
      SCHEMA.split("\n")
        .filter((line) => !line.includes("last_run_count"))
        .join("\n"),
    );
    db.exec(`INSERT INTO sources (id, display_name, last_run_at, last_run_ok) VALUES ('storia', 'storia.ro', 5, 1)`);
    expect(columns(db, "sources")).not.toContain("last_run_count");
    db.exec(SCHEMA);
    addMissingColumns(db);
    expect(db.prepare("SELECT last_run_ok, last_run_count FROM sources").get()).toEqual({
      last_run_ok: 1,
      last_run_count: null,
    });
  });

  it("adds price_plus_vat to an old database and keeps its rows", () => {
    const db = new Database(":memory:");
    db.exec(OLD_TABLES);
    db.exec(SCHEMA);
    addMissingColumns(db);

    expect(columns(db, "listings")).toContain("price_plus_vat");
    expect(db.prepare("SELECT price_eur, price_plus_vat FROM listings").get()).toEqual({
      price_eur: 92033,
      price_plus_vat: null,
    });
  });

  it("is a no-op on the next boot and on a new database", () => {
    const old = new Database(":memory:");
    old.exec(OLD_TABLES);
    addMissingColumns(old);
    expect(() => addMissingColumns(old)).not.toThrow();

    const fresh = new Database(":memory:");
    fresh.exec(SCHEMA);
    expect(() => addMissingColumns(fresh)).not.toThrow();
    expect(columns(fresh, "listings").filter((c) => c === "price_plus_vat")).toHaveLength(1);
  });
});

describe("gone_at, card_text and the card text backfill", () => {
  const BEFORE_IMPORT = SCHEMA.split("\n")
    .filter((line) => !line.includes("gone_at") && !line.includes("card_text"))
    .join("\n");

  function oldDatabase(): Database.Database {
    const db = new Database(":memory:");
    db.exec(BEFORE_IMPORT);
    db.exec(`INSERT INTO sources (id, display_name) VALUES ('storia', 'storia.ro')`);
    const insert = db.prepare(
      `INSERT INTO listings (source_id, source_uid, url, price_eur, first_seen, last_seen, raw_json)
       VALUES ('storia', ?, ?, 92033, 1, 2, ?)`,
    );
    insert.run(
      "snippet",
      "https://www.storia.ro/ro/oferta/a",
      JSON.stringify({ snippet: "2 camere, Circumvalațiunii" }),
    );
    insert.run("long", "https://www.storia.ro/ro/oferta/b", JSON.stringify({ snippet: "x".repeat(1500) }));
    insert.run("none", "https://www.storia.ro/ro/oferta/c", JSON.stringify({}));
    insert.run("number", "https://www.storia.ro/ro/oferta/d", JSON.stringify({ snippet: 42 }));
    insert.run("broken", "https://www.storia.ro/ro/oferta/e", "{not json");
    insert.run("null", "https://www.storia.ro/ro/oferta/f", null);
    return db;
  }

  const cardTexts = (db: Database.Database) =>
    Object.fromEntries(
      (
        db.prepare("SELECT source_uid, card_text FROM listings").all() as {
          source_uid: string;
          card_text: string | null;
        }[]
      ).map((r) => [r.source_uid, r.card_text]),
    );

  it("adds both columns to a database of the old shape and keeps its rows", () => {
    const db = oldDatabase();
    expect(columns(db, "listings")).not.toContain("gone_at");
    expect(columns(db, "listings")).not.toContain("card_text");
    db.exec(SCHEMA);
    addMissingColumns(db);
    expect(columns(db, "listings")).toEqual(expect.arrayContaining(["gone_at", "card_text"]));
    expect(db.prepare("SELECT COUNT(*) AS n FROM listings WHERE gone_at IS NULL AND price_eur = 92033").get()).toEqual({
      n: 6,
    });
  });

  it("fills card_text from the stored snippet, cut to 1,000 characters, and skips rows without a text one", () => {
    const db = oldDatabase();
    db.exec(SCHEMA);
    addMissingColumns(db);
    expect(backfillCardText(db)).toBe(2);
    const texts = cardTexts(db);
    expect(texts.snippet).toBe("2 camere, Circumvalațiunii");
    expect(texts.long).toHaveLength(1000);
    expect([texts.none, texts.number, texts.broken, texts.null]).toEqual([null, null, null, null]);
  });

  it("leaves a card text already there alone, so a second run changes nothing", () => {
    const db = oldDatabase();
    db.exec(SCHEMA);
    addMissingColumns(db);
    db.prepare("UPDATE listings SET card_text = 'from an import' WHERE source_uid = 'snippet'").run();
    expect(backfillCardText(db)).toBe(1);
    expect(backfillCardText(db)).toBe(0);
    expect(cardTexts(db).snippet).toBe("from an import");
  });
});

describe("starred_at", () => {
  it("adds the column to a database without it, keeps every row and leaves them unstarred", () => {
    const db = new Database(":memory:");
    db.exec(
      SCHEMA.split("\n")
        .filter((line) => !line.includes("starred_at"))
        .join("\n"),
    );
    db.exec(`INSERT INTO sources (id, display_name) VALUES ('storia', 'storia.ro')`);
    db.exec(`INSERT INTO listings (source_id, source_uid, url, price_eur, first_seen, last_seen, gone_at)
      VALUES ('storia', 'a', 'https://www.storia.ro/ro/oferta/a', 90000, 1, 2, NULL),
             ('storia', 'b', 'https://www.storia.ro/ro/oferta/b', 80000, 1, 2, 3)`);
    expect(columns(db, "listings")).not.toContain("starred_at");

    db.exec(SCHEMA);
    addMissingColumns(db);
    addMissingColumns(db);

    expect(columns(db, "listings").filter((c) => c === "starred_at")).toHaveLength(1);
    expect(db.prepare("SELECT source_uid, price_eur, gone_at, starred_at FROM listings ORDER BY id").all()).toEqual([
      { source_uid: "a", price_eur: 90000, gone_at: null, starred_at: null },
      { source_uid: "b", price_eur: 80000, gone_at: 3, starred_at: null },
    ]);
  });
});

describe("dropRetiredSources", () => {
  it("deletes imobiliare's and hitchmosher's rows, their listings and their price history, and keeps the feed's", () => {
    const db = new Database(":memory:");
    db.pragma("foreign_keys = ON");
    db.exec(SCHEMA);
    const source = db.prepare("INSERT INTO sources (id, display_name) VALUES (?, ?)");
    const listing = db.prepare(
      "INSERT INTO listings (source_id, source_uid, url, first_seen, last_seen) VALUES (?, ?, ?, 1, 1)",
    );
    const price = db.prepare("INSERT INTO price_history (listing_id, observed_at, price_eur) VALUES (?, 1, 90000)");
    for (const [id, name] of [
      ["imobiliare", "imobiliare.ro"],
      ["hitchmosher", "hitchmosher.ro"],
      ["imobiliare-feed", "imobiliare.ro (RSS)"],
      ["storia", "storia.ro"],
    ] as const) {
      source.run(id, name);
      for (const uid of ["a", "b"]) {
        const row = listing.run(id, uid, `https://example.test/${id}/${uid}`);
        price.run(row.lastInsertRowid);
      }
    }

    expect(dropRetiredSources(db)).toEqual({ listings: 4, sources: 2 });

    const ids = (sql: string) => (db.prepare(sql).all() as { id: string }[]).map((r) => r.id);
    expect(ids("SELECT id FROM sources ORDER BY id")).toEqual(["imobiliare-feed", "storia"]);
    expect(ids("SELECT DISTINCT source_id AS id FROM listings ORDER BY source_id")).toEqual([
      "imobiliare-feed",
      "storia",
    ]);
    expect(db.prepare("SELECT count(*) AS n FROM price_history").get()).toEqual({ n: 4 });
    expect(dropRetiredSources(db)).toEqual({ listings: 0, sources: 0 });
  });
});

describe("the saved table, unread since brief 45", () => {
  // The table as schema.sql created it until brief 45. A database made before then keeps it.
  const SAVED_TABLE = `
  CREATE TABLE IF NOT EXISTS saved (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    url          TEXT NOT NULL UNIQUE,
    site         TEXT NOT NULL,
    title        TEXT,
    price_eur    INTEGER,
    price_plus_vat INTEGER,
    rooms        INTEGER,
    sqm          REAL,
    floor        INTEGER,
    floors_total INTEGER,
    year_built   INTEGER,
    location     TEXT,
    partitioning TEXT,
    image_url    TEXT,
    notes        TEXT,
    raw_json     TEXT,
    fetched_at   INTEGER,
    saved_at     INTEGER NOT NULL,
    updated_at   INTEGER NOT NULL
  );
  `;
  const tables = (db: Database.Database) =>
    (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map((t) => t.name);

  it("keeps the table and its rows in a database that has them, boot after boot", () => {
    const db = new Database(":memory:");
    db.exec(SCHEMA);
    db.exec(SAVED_TABLE);
    db.exec(`INSERT INTO saved (url, site, price_eur, notes, saved_at, updated_at)
      VALUES ('https://www.storia.ro/ro/oferta/x', 'storia.ro', 72000, 'call on Monday', 1, 1)`);
    for (let boot = 0; boot < 2; boot++) {
      db.exec(SCHEMA);
      addMissingColumns(db);
      dropRetiredSources(db);
    }
    expect(db.prepare("SELECT url, price_eur, notes FROM saved").all()).toEqual([
      { url: "https://www.storia.ro/ro/oferta/x", price_eur: 72000, notes: "call on Monday" },
    ]);
  });

  it("is not in a new database, which boots without it", () => {
    const db = new Database(":memory:");
    db.exec(SCHEMA);
    expect(() => addMissingColumns(db)).not.toThrow();
    expect(() => dropRetiredSources(db)).not.toThrow();
    expect(tables(db)).not.toContain("saved");
    expect(tables(db)).toContain("listings");
  });
});
