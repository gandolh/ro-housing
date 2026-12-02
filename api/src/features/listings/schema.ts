import { z } from "zod";

export const LISTING_SORTS = ["newest", "priceAsc", "priceDesc", "ppsqmAsc"] as const;

export const listingQuerySchema = z.object({
  q: z.string().max(200).optional(),
  maxPrice: z.coerce.number().positive().max(100_000_000).optional(),
  rooms: z
    .string()
    .regex(/^[1-4](,[1-4])*$/)
    .optional(),
  source: z.string().optional(),
  sort: z.enum(LISTING_SORTS).optional(),
});

const listingSchema = z.object({
  id: z.number(),
  sourceId: z.string(),
  sourceUid: z.string(),
  url: z.string(),
  title: z.string().nullable(),
  priceEur: z.number().nullable(),
  pricePlusVat: z.boolean(),
  rooms: z.number().nullable(),
  sqm: z.number().nullable(),
  location: z.string().nullable(),
  firstSeen: z.number(),
  lastSeen: z.number(),
  history: z.array(z.object({ observedAt: z.number(), priceEur: z.number().nullable() })),
});

export const listingListSchema = z.array(listingSchema);
