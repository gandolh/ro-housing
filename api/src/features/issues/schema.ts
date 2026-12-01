import { z } from "zod";

export const MAX_ISSUE_CHARS = 5000;

export const issueStatusSchema = z.object({ count: z.number(), max: z.number() });

export const issueInputSchema = z.object(
  {
    body: z
      .string({ error: "body is required" })
      .trim()
      .min(1, "body is required")
      .max(MAX_ISSUE_CHARS, `body too long (max ${MAX_ISSUE_CHARS} chars)`),
  },
  { error: "body is required" },
);

export const issueCreatedSchema = z.object({ id: z.string(), count: z.number(), max: z.number() });
