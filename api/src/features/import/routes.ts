import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { IMPORT_ROUTE } from "../../config.ts";
import { errorSchema } from "../../lib/error-body.ts";
import { bearerMatches, tokenDigest } from "../../plugins/auth.ts";
import { IMPORT_BODY_LIMIT, importBodySchema, importResultSchema } from "./schema.ts";
import { importRun } from "./store.ts";

const LOGGED_ERROR_LENGTH = 300;

export interface ImportOptions {
  token: string;
}

export const importRoutes: FastifyPluginAsyncZod<ImportOptions> = async (app, { token }) => {
  const expected = tokenDigest(token);

  app.post(
    IMPORT_ROUTE,
    {
      bodyLimit: IMPORT_BODY_LIMIT,
      onRequest: async (req, reply) => {
        if (bearerMatches(req.headers.authorization, expected)) return;
        return reply.code(401).send({ error: "unauthorized" });
      },
      schema: { body: importBodySchema, response: { 200: importResultSchema, 401: errorSchema } },
    },
    async (req) => {
      const { source, ok, complete, error, listings } = req.body;
      if (!ok) {
        req.log.warn(
          { sourceId: source.id, error: error?.slice(0, LOGGED_ERROR_LENGTH) },
          "an import reported a failed run",
        );
      }
      return importRun({ source, ok, complete, listings }, Date.now());
    },
  );
};
