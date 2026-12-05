import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { sourceListSchema } from "./schema.ts";
import { listSources } from "./store.ts";

export const sourcesRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get("/api/sources", { schema: { response: { 200: sourceListSchema } } }, async () => {
    return listSources().map((s) => ({
      id: s.id,
      displayName: s.display_name,
      lastRunAt: s.last_run_at,
      lastRunOk: s.last_run_ok === null ? null : s.last_run_ok === 1,
      lastRunCount: s.last_run_count,
    }));
  });
};
