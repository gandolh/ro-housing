import { z } from "zod";

const sourceSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  searchUrl: z.string().nullable(),
  enabled: z.boolean(),
  lastRunAt: z.number().nullable(),
  lastRunOk: z.boolean().nullable(),
  lastRunCount: z.number().nullable(),
});

export const sourceListSchema = z.array(sourceSchema);

export const sourceParamsSchema = z.object({ id: z.string() });

export const sourceUpdateSchema = z.object({
  searchUrl: z.string().nullable().optional(),
  enabled: z.boolean().optional(),
});

export const sourceSavedSchema = z.object({ ok: z.literal(true) });
