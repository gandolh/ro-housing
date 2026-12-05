import { z } from "zod";

const sourceSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  lastRunAt: z.number().nullable(),
  lastRunOk: z.boolean().nullable(),
  lastRunCount: z.number().nullable(),
});

export const sourceListSchema = z.array(sourceSchema);
