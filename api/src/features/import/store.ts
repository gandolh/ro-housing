import { db } from "../../db/index.ts";
import { markMissingGone, upsertListing } from "../listings/index.ts";
import { markSourceRun, upsertSource } from "../sources/index.ts";
import { cleanListing } from "./clean.ts";
import type { ImportBody, ImportResult } from "./schema.ts";

type ImportRun = Pick<ImportBody, "source" | "ok" | "complete" | "listings">;

export const importRun = db.transaction((run: ImportRun, now: number): ImportResult => {
  const { id, displayName } = run.source;
  upsertSource(id, displayName);
  const result: ImportResult = {
    returned: run.listings.length,
    inserted: 0,
    updated: 0,
    priceChanges: 0,
    gone: 0,
    skipped: 0,
  };
  if (!run.ok) {
    markSourceRun(id, false, null, now);
    return result;
  }

  for (const listing of run.listings) {
    const clean = cleanListing(listing);
    if (clean === undefined) {
      result.skipped++;
      continue;
    }
    const outcome = upsertListing(id, clean, now);
    if (outcome.inserted) result.inserted++;
    else result.updated++;
    if (outcome.priceChanged) result.priceChanges++;
  }

  const stored = result.inserted + result.updated;
  if (run.complete && stored > 0) {
    result.gone = markMissingGone(
      id,
      run.listings.map((listing) => listing.sourceUid),
      now,
    );
  }
  markSourceRun(id, true, stored, now);
  return result;
});
