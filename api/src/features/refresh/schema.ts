import { z } from "zod";

const sourceRunSchema = z.object({
  id: z.string(),
  ok: z.boolean(),
  count: z.number(),
  errorMsg: z.string().optional(),
  warning: z.string().optional(),
});

export const refreshResultSchema = z.object({ perSource: z.array(sourceRunSchema) });
