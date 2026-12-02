import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import type { FastifyBaseLogger } from "fastify";
import { ADAPTER_REGISTRY } from "../../adapters/index.ts";
import { errorSchema } from "../../lib/error-body.ts";
import { RESTARTING } from "../../plugins/shutdown.ts";
import { upsertListing } from "../listings/index.ts";
import { listSources, markSourceRun } from "../sources/index.ts";
import { refreshResultSchema } from "./schema.ts";

let running = false;

export const EMPTY_RUN_WARNING = "no listings found";

export const refreshRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    "/api/refresh",
    { schema: { response: { 200: refreshResultSchema, 409: errorSchema, 503: errorSchema } } },
    async (_req, reply) => {
      if (running) {
        return reply.code(409).send({ error: "a refresh is already running" });
      }
      running = true;
      try {
        return await refreshAll(app.log, app.shutdownSignal);
      } catch (err) {
        if (!app.shutdownSignal.aborted) throw err;
        return reply.code(503).send({ error: RESTARTING });
      } finally {
        running = false;
      }
    },
  );
};

async function refreshAll(log: FastifyBaseLogger, signal: AbortSignal) {
  const sources = listSources();
  const results: {
    id: string;
    ok: boolean;
    count: number;
    errorMsg?: string;
    warning?: string;
  }[] = [];

  for (const src of sources) {
    signal.throwIfAborted();
    if (src.enabled !== 1 || !src.search_url) continue;
    const adapter = ADAPTER_REGISTRY[src.id];
    if (!adapter) {
      results.push({
        id: src.id,
        ok: false,
        count: 0,
        errorMsg: "no adapter registered",
      });
      markSourceRun(src.id, false);
      continue;
    }
    try {
      const scraped = await adapter.scrape(src.search_url, signal);
      const now = Date.now();
      for (const row of scraped) {
        upsertListing(src.id, { ...row, text: typeof row.raw.snippet === "string" ? row.raw.snippet : null }, now);
      }
      markSourceRun(src.id, true, scraped.length);
      results.push({
        id: src.id,
        ok: true,
        count: scraped.length,
        ...(scraped.length === 0 ? { warning: EMPTY_RUN_WARNING } : {}),
      });
    } catch (err) {
      signal.throwIfAborted();
      log.error({ err, sourceId: src.id }, "adapter failed");
      markSourceRun(src.id, false);
      results.push({
        id: src.id,
        ok: false,
        count: 0,
        errorMsg: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { perSource: results };
}
