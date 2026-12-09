# ro-housing

A house-hunting tool for one person looking to buy a flat in Timișoara. It pulls apartments for sale from storia.ro and six local agency sites into one table, lists new Timișoara flats from imobiliare.ro's RSS feed, and lets you star the flats you want to compare.

<p align="center">
  <img src="docs/images/hero.webp" width="100%" alt="Listings: a search box, max price, rooms 1 to 4+, a Starred toggle, the source and sort selects, 11 listings and a Refresh prompt button, the line blitz.ro failed on its last run, then made-up apartments from storia, blitz, apostu, foxfort and primum in one table with rooms, m², price, €/m², age, a small line of the price over time and a star, two of them filled">
</p>

**Status:** Personal project, on the owner's VPS behind sign-in since 2026-11-05; the last rollout was on 2026-11-28. Everything since the rethink of 2026-12-02 (the import, `npm run refresh`, the search, the stars and the single screen) is built on `main` but not deployed; the images show `main` on 2026-12-05. Listings come in from `npm run refresh`, which runs the scrapers on the owner's computer and posts what they find to the app. imobiliare.ro's search scraper was removed on 2026-12-05: since 2026-10-16 the site has answered it with a bot check.

## What it does

- Collects listings from up to seven sites into one table you can sort by price, m² or date and filter by site, with €/m² worked out for every row. A price quoted before VAT ("+ TVA") is marked as such, so €/m² compares like with like.
- Lists new Timișoara flats for sale from imobiliare.ro's public RSS feed, with the title and the link only, since imobiliare.ro answers the app's own requests with a bot check. Each link opens in your browser.
- Doesn't dim a site's listings as gone when its run found no listings at all, which usually means its page changed; `npm run refresh` reports the site as empty instead.
- Keeps each listing's price history, one point per price change, drawn as a small line beside it.
- Searches the listings by words in the title, the area or the ad's text, with a max price, a number of rooms and a site; the address keeps the search.
- Puts a star on the flats you want to compare. **Starred** lists them, listings no longer on their site included, marked gone.
- Asks you to sign in: with a local account the owner makes with a script, or with "Sign in with Ward", the account service the owner's other apps share. There is no sign-up page.

Each listing site shows only its own ads, and a spreadsheet means copying every field by hand. This tool covers one city, one buyer and flats for sale only. It does not merge a flat listed on two sites, refresh on a schedule, or store photos, only links to them.

## Screenshots

| The starred flats on a phone |
|---|
| <img src="docs/images/starred-phone.webp" width="300" alt="The app in a narrow window with the Starred toggle on: the search fields stacked, 2 listings, a Refresh prompt button, the line blitz.ro failed on its last run, then two cards, each with its price and €/m² (one marked +TVA), its title, rooms, m², age, area, source and a filled star"> |

The screens show made-up listings from [demo-seed.mjs](docs/images/demo-seed.mjs). How each image was made: [docs/images/shots.md](docs/images/shots.md).

## How it works

Three npm packages. `api/` is a Fastify server on SQLite. `scraper/` is `npm run refresh`: on the owner's computer it runs one scraper per site in turn (cheerio on plain HTML, or a headless Chromium driven by Playwright when a site needs a real browser) and posts each site's listings to the API's import route. `web/` is a React app built with Vite, Tailwind and Base UI, served at `/ro-housing/`; it reaches the API at `/ro-housing-api`, through Vite's proxy in development and Caddy on the VPS. Sign-in comes from ward-auth, a small library vendored into `api/vendor/ward` and `web/vendor/ward`. On the VPS the API runs in one container, capped at one CPU and 1 GiB of memory; Chromium stays on the owner's computer, in `scraper/`.

```mermaid
flowchart LR
  web["web/<br/>React + Vite"] -- "/ro-housing-api/*" --> api["api/<br/>Fastify + sign-in"]
  api --> db[("SQLite<br/>data/ro-housing.db")]
  refresh["npm run refresh<br/>owner's computer"] -- "one scraper per site" --> sites["listing sites"]
  refresh -- "POST /api/import" --> api
```

More in [docs/architecture.md](docs/architecture.md), and how each scraper reads its site in [docs/adapters.md](docs/adapters.md). Self-hosted Firecrawl with a local model was tried on 2026-10-28 and left out: it needs five containers and 2 to 3 GiB of RAM before a model is loaded. What it would take on a bigger machine: [docs/research-firecrawl-ollama.md](docs/research-firecrawl-ollama.md#firecrawl-on-a-bigger-machine).

## Run it locally

Requires Node 24 and npm. Make your account once, then use two terminals:

```bash
cd api && npm install && npm run seed   # asks for a username and password
cd api && npm run dev                   # API on http://127.0.0.1:3000
cd web && npm install && npm run dev    # web app on http://127.0.0.1:5173/ro-housing/
```

Open <http://127.0.0.1:5173/ro-housing/> and sign in. To fill **Listings**, run `npm ci --prefix scraper` once (it downloads Chromium), then `npm run refresh` from the repo root against the local API ([docs/getting-started.md](docs/getting-started.md#refreshing) has the two settings). The API creates its database, `data/ro-housing.db`, on the first start. Settings, tests and known problems: [docs/getting-started.md](docs/getting-started.md).

## Project layout

| Path | What lives there |
|---|---|
| `api/` | Fastify server: the database, sign-in, the routes, the seed script |
| `scraper/` | `npm run refresh`: the seven search scrapers and the RSS feed reader, run on the owner's computer, never in the image |
| `web/` | React app: Listings, its one screen, and the shared UI components |
| `data/` | The SQLite file, created on first start, not in git |
| `infrastructure/` | The container: `Dockerfile` and `docker-compose.yml` for the VPS |
| `docs/` | Setup, architecture, the scrapers, decisions, the worklog and the images here |

## Docs

- [docs/](docs/README.md): setup, what the app is and isn't, how it's built, the scrapers, the design system, tests, decisions and the session-by-session worklog
- [docs/owner-setup.md](docs/owner-setup.md): putting it on the VPS (port, settings, routes, volume, caps) and the owner's steps

## License

No license yet; all rights reserved.
