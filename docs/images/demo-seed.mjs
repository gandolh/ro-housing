import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const root = process.argv[2];
const api = process.argv[3] ?? "http://127.0.0.1:3000";
const user = process.env.DEMO_USER;
const pass = process.env.DEMO_PASS;
if (!root || !user || !pass) {
  console.error("usage: DEMO_USER=<name> DEMO_PASS=<password> node docs/images/demo-seed.mjs <clone-root> [api-base]");
  process.exit(1);
}

const login = await fetch(`${api}/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username: user, password: pass }),
});
if (!login.ok) {
  throw new Error(`POST /auth/login → ${login.status}: ${await login.text()}`);
}
const cookie = login.headers
  .getSetCookie()
  .map((c) => c.split(";")[0])
  .join("; ");

const require = createRequire(join(resolve(root), "api", "package.json"));
const Database = require("better-sqlite3");
const db = new Database(join(resolve(root), "data", "ro-housing.db"));

const DAY = 86_400_000;
const now = Date.now();

const RAN = ["storia", "blitz", "foxfort", "apostu", "primum", "district", "agentie-imo-tm"];
const DISPLAY_NAMES = {
  storia: "storia.ro",
  blitz: "blitz.ro",
  foxfort: "foxfort.ro",
  apostu: "apostuestate.ro",
  primum: "primum.ro",
  district: "districtestate.ro",
  "agentie-imo-tm": "agentie-imobiliare-timisoara.ro",
};
const FAILED = "blitz";

const LISTINGS = [
  ["storia", "Apartament 2 camere, Soarelui, centrală proprie", 2, 52, "Soarelui", 21, [92000, 92000, 89000]],
  [
    "blitz",
    "Apartament 3 camere decomandat, Circumvalațiunii",
    3,
    68,
    "Circumvalațiunii",
    30,
    [124000, 121000, 121000, 118000],
  ],
  ["foxfort", "Apartament 3 camere, zona Iosefin, bloc nou", 3, 74, "Iosefin", 12, [135000, 135000]],
  ["storia", "Garsonieră renovată, Complexul Studențesc", 1, 32, "Complexul Studențesc", 5, [54500], { goneDays: 2 }],
  ["foxfort", "Apartament 2 camere, Fabric, etaj 2", 2, 49, "Fabric", 17, [85000, 85000, 82000]],
  ["apostu", "Apartament 2 camere, Freidorf, bloc 2025", 2, 50, "Freidorf", 9, [104000, 102000], { plusVat: true }],
  ["primum", "Apartament 2 camere, Calea Aradului, lift", 2, 50, "Calea Aradului", 14, [108000, 108000, 108000]],
  ["district", "Apartament 4 camere, Elisabetin, casă interbelică", 4, 112, "Elisabetin", 26, [255000, 249000, 245000]],
  ["storia", "Apartament 3 camere, Dâmbovița, renovat", 3, 64, "Dâmbovița", 6, [112000, 109000]],
  ["blitz", "Garsonieră, Lipovei, etaj 1", 1, 28, "Lipovei", 1, [47000]],
  ["storia", "Apartament 3 camere, Take Ionescu, două băi", 3, 80, "Take Ionescu", 19, [165000, 162000, 159000]],
  // The long values the layout has to hold: a six-figure price over a four-figure €/m², a "+ TVA" price, and a feed
  // row with no rooms, size or price from the source with the longest display name.
  ["storia", "Apartament 2 camere, Lipovei, 125.000 €", 2, 68, "Lipovei", 3, [125000]],
  [
    "foxfort",
    "Apartament 2 camere, Ghiroda, bloc nou, 92.033 € + TVA",
    2,
    50,
    "Ghiroda",
    4,
    [92033],
    { plusVat: true },
  ],
  ["agentie-imo-tm", "Apartament de vânzare, Timișoara", null, null, null, 2, []],
];

const runAt = now - 60_000;

const addSource = db.prepare(`INSERT OR IGNORE INTO sources (id, display_name) VALUES (?, ?)`);
const markRun = db.prepare(`UPDATE sources SET last_run_at = ?, last_run_ok = ?, last_run_count = ? WHERE id = ?`);
for (const id of RAN) {
  addSource.run(id, DISPLAY_NAMES[id]);
  const failed = id === FAILED;
  const found = LISTINGS.filter(([source, , , , , , , opts]) => source === id && !opts?.goneDays).length;
  markRun.run(runAt, failed ? 0 : 1, failed ? null : found, id);
}

const insertListing = db.prepare(`
  INSERT INTO listings (source_id, source_uid, url, title, price_eur, price_plus_vat, rooms, sqm, location, first_seen, last_seen, raw_json)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}')
  ON CONFLICT(source_id, source_uid) DO NOTHING
  RETURNING id
`);
const touchListing = db.prepare(`UPDATE listings SET last_seen = ? WHERE source_id = ? AND source_uid = ?`);
const insertPrice = db.prepare(
  `INSERT OR IGNORE INTO price_history (listing_id, observed_at, price_eur) VALUES (?, ?, ?)`,
);

LISTINGS.forEach(([source, title, rooms, sqm, location, age, prices, opts], i) => {
  const uid = `demo-${i + 1}`;
  const firstSeen = now - age * DAY;
  const lastSeen = opts?.goneDays ? now - opts.goneDays * DAY : runAt - 1_000;
  const row = insertListing.get(
    source,
    uid,
    `https://example.com/${source}/${uid}`,
    title,
    prices.at(-1) ?? null,
    opts?.plusVat ? 1 : null,
    rooms,
    sqm,
    location,
    firstSeen,
    lastSeen,
  );
  if (!row) {
    touchListing.run(lastSeen, source, uid);
    return;
  }
  prices.forEach((p, k) => {
    const at = prices.length === 1 ? lastSeen : firstSeen + ((lastSeen - firstSeen) * k) / (prices.length - 1);
    insertPrice.run(row.id, Math.round(at), p);
  });
});

// Two listings carry a star, so the Starred filter has something to show.
const STARRED = ["demo-1", "demo-6"];
const idOf = db.prepare(`SELECT id FROM listings WHERE source_uid = ?`);

for (const uid of STARRED) {
  const { id } = idOf.get(uid);
  const res = await fetch(`${api}/api/listings/${id}/star`, { method: "PUT", headers: { Cookie: cookie } });
  if (res.status !== 204) {
    throw new Error(`PUT /api/listings/${id}/star → ${res.status}: ${await res.text()}`);
  }
}

console.log(`seeded ${LISTINGS.length} listings, ${STARRED.length} of them starred`);
