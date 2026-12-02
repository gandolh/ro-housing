import { z } from "zod";

export const IMPORT_BODY_LIMIT = 5 * 1024 * 1024;
const MAX_LISTINGS = 2000;

const importListingSchema = z.object({
  sourceUid: z.string(),
  url: z.string(),
  title: z.string().nullish(),
  priceEur: z.number().nullish(),
  pricePlusVat: z.boolean().nullish(),
  rooms: z.number().nullish(),
  sqm: z.number().nullish(),
  location: z.string().nullish(),
  text: z.string().nullish(),
  raw: z.record(z.string(), z.unknown()).nullish(),
});

export type ImportListing = z.infer<typeof importListingSchema>;

export const importBodySchema = z.object({
  source: z.object({
    id: z.string().regex(/^[a-z0-9-]{1,40}$/, "source.id must be 1 to 40 lowercase letters, digits or dashes"),
    displayName: z.string().min(1).max(80),
  }),
  ok: z.boolean(),
  complete: z.boolean(),
  error: z.string().optional(),
  listings: z.array(importListingSchema).max(MAX_LISTINGS),
});

export type ImportBody = z.infer<typeof importBodySchema>;

export const importResultSchema = z.object({
  returned: z.number(),
  inserted: z.number(),
  updated: z.number(),
  priceChanges: z.number(),
  gone: z.number(),
  skipped: z.number(),
});

export type ImportResult = z.infer<typeof importResultSchema>;
