import { hasZodFastifySchemaValidationErrors, ResponseSerializationError } from "@fastify/type-provider-zod";
import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";

export const INTERNAL_ERROR_MESSAGE = "The server hit an error. Try again, or check its log.";

function statusOf(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null || !("statusCode" in error)) return undefined;
  return typeof error.statusCode === "number" ? error.statusCode : undefined;
}

const errorHandling: FastifyPluginAsync = async (app) => {
  app.setErrorHandler((error: unknown, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      return reply.code(400).send({ error: error.validation[0]?.message ?? "The request is not valid." });
    }

    const status = statusOf(error);
    if (status !== undefined && status >= 400 && status < 500) {
      const message = error instanceof Error ? error.message : "The request is not valid.";
      return reply.code(status).send({ error: message });
    }

    if (error instanceof ResponseSerializationError) {
      request.log.error(
        { name: error.name, code: error.code, method: error.method, url: error.url },
        "a reply does not match its response schema",
      );
    } else {
      request.log.error({ err: error }, "unhandled error");
    }
    return reply.code(500).send({ error: INTERNAL_ERROR_MESSAGE });
  });
};

export const errors = fp(errorHandling, { name: "errors" });
