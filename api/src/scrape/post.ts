import { z } from "zod";
import { IMPORT_ROUTE } from "../config.ts";

export interface ImportRun {
  source: { id: string; displayName: string };
  ok: boolean;
  complete: boolean;
  error?: string;
  listings: readonly unknown[];
}

const importResultSchema = z.object({
  returned: z.number(),
  inserted: z.number(),
  updated: z.number(),
  priceChanges: z.number(),
  gone: z.number(),
  skipped: z.number(),
});

export type ImportResult = z.infer<typeof importResultSchema>;

const errorBodySchema = z.object({ error: z.string() });

export interface Server {
  url: string;
  token: string;
  settingsFile: string;
}

type Posted =
  { kind: "imported"; result: ImportResult } | { kind: "refused"; message: string } | { kind: "stop"; message: string };

const messageOf = (err: unknown): string => (err instanceof Error ? err.message : String(err));

function causeOf(err: unknown): string {
  const cause = err instanceof Error ? err.cause : undefined;
  return cause instanceof Error ? cause.message : messageOf(err);
}

export async function postRun(
  server: Server,
  run: ImportRun,
  timeoutMs: number,
  signal: AbortSignal,
  fetcher: typeof fetch,
): Promise<Posted> {
  const endpoint = `${server.url}${IMPORT_ROUTE}`;
  const timeout = AbortSignal.timeout(timeoutMs);
  let status: number;
  let text: string;
  try {
    const res = await fetcher(endpoint, {
      method: "POST",
      headers: {
        authorization: `Bearer ${server.token}`,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(run),
      signal: AbortSignal.any([signal, timeout]),
    });
    status = res.status;
    text = await res.text();
  } catch (err) {
    signal.throwIfAborted();
    if (timeout.aborted) return { kind: "stop", message: `No answer from ${endpoint} in ${timeoutMs / 1000} s.` };
    return { kind: "stop", message: `Cannot reach ${endpoint}: ${causeOf(err)}.` };
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = undefined;
  }
  const said = errorBodySchema.safeParse(body);
  const error = said.success ? said.data.error : undefined;

  if (status === 200) {
    const result = importResultSchema.safeParse(body);
    if (result.success) return { kind: "imported", result: result.data };
    return {
      kind: "stop",
      message: `${endpoint} answered 200 with something that is not an import result: is RO_HOUSING_URL the API's address?`,
    };
  }
  if (status === 400 || status === 413) return { kind: "refused", message: error ?? `HTTP ${status}` };
  if (status === 401) {
    return {
      kind: "stop",
      message: `${endpoint} refused the import token (401): check RO_HOUSING_IMPORT_TOKEN in the environment or ${server.settingsFile}.`,
    };
  }
  if (status === 404) {
    return {
      kind: "stop",
      message: `${endpoint} answered 404: is RO_HOUSING_URL the API's address (on the VPS it ends in /ro-housing-api)?`,
    };
  }
  return { kind: "stop", message: `${endpoint} answered HTTP ${status}${error ? `: ${error}` : ""}.` };
}
