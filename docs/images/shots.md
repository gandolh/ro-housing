# README images

How each image was made, so the next refresh is a re-run. Re-take an image when the screen it shows changes.

Both come from the API and Vite running on a throwaway database with the data from [demo-seed.mjs](demo-seed.mjs):
eleven listings with invented titles, prices and histories, set in real Timișoara neighbourhoods, two of them starred,
and blitz.ro's last run marked failed. No listing site is asked.

| File | Shows | How to reach that state | Viewport | Taken |
|---|---|---|---|---|
| hero.webp | Listings, the one screen, with the search, the head band and the table | Fresh seed, open the app | 1100×804 @2x, scaled to 1600 px wide | 2026-12-05, checked 2026-12-06 |
| starred-phone.webp | The Starred view on a phone: two cards with filled stars | Fresh seed, open `/ro-housing/?starred=1`; the whole page | 390×844 @3x, full page, scaled to 780 px | 2026-12-05, checked 2026-12-06 |

## Demo data

1. Use a clone outside your working copy, or your own checkout with no database yet (`data/` is ignored by git):
   run `npm install` in `api/` and in `web/`.
2. Make a demo account, with the password only in your shell: `export DEMO_PASS=$(openssl rand -hex 12)`, then
   `cd api && SEED_USERNAME=demo SEED_PASSWORD="$DEMO_PASS" npm run seed`. Then start both dev servers with
   `npm run dev` in each. The seed creates the database and its tables.
3. From any checkout, point the seed at that copy, signed in as that account:

   ```bash
   DEMO_USER=demo DEMO_PASS="$DEMO_PASS" node docs/images/demo-seed.mjs /path/to/clone
   ```

   It signs in first, so a wrong password changes nothing. Then it writes the listings and the sources' last runs
   straight into the copy's `data/ro-housing.db`, and stars two listings through `PUT /api/listings/:id/star` on
   `http://127.0.0.1:3000`, or on the address given as a second argument. Running it twice adds nothing new.

## Capture method

- Browser: Playwright's Chromium on 2026-12-05, light theme, signed in through the login page, the pointer moved to a
  corner so no control shows its hover state. The hero is the viewport; the phone shot is the full page, with the
  footer.
- Stills: PNG to WebP with `ffmpeg -i in.png -vf scale=1600:-1:flags=lanczos -c:v libwebp -quality 82 out.webp`, with
  780 instead of 1600 for the phone shot.
- Afterwards stop both dev servers and delete the scratch database.
