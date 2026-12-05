import { serializerCompiler, validatorCompiler } from "@fastify/type-provider-zod";
import Fastify, { type FastifyInstance, type FastifyServerOptions } from "fastify";
import type { Config } from "./config.ts";
import { stripApiPrefix } from "./lib/api-prefix.ts";
import { auth } from "./plugins/auth.ts";
import { errors } from "./plugins/errors.ts";
import { allowedHostnames, hostGuard } from "./plugins/host-guard.ts";
import { originGuard, webOrigins } from "./plugins/origin-guard.ts";
import { shutdown } from "./plugins/shutdown.ts";
import { healthRoutes } from "./features/health/index.ts";
import { importRoutes } from "./features/import/index.ts";
import { listingsRoutes } from "./features/listings/index.ts";
import { sourcesRoutes } from "./features/sources/index.ts";

type ServerOptions = Pick<FastifyServerOptions, "logger" | "keepAliveTimeout">;

export interface BuildAppOptions {
  server?: ServerOptions;
}

export async function buildApp(config: Config, options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({
    ...options.server,
    rewriteUrl: (request) => stripApiPrefix(request.url ?? "/"),
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(errors);
  await app.register(shutdown);
  await app.register(hostGuard, { allowed: allowedHostnames(config.host, config.publicOrigin) });
  await app.register(originGuard, { allowed: webOrigins(config.webOrigins, config.publicOrigin) });
  await app.register(auth, {
    publicOrigin: config.publicOrigin,
    ward: config.ward,
    trustedProxies: config.trustedProxies,
    importToken: config.importToken,
  });

  await app.register(healthRoutes);
  await app.register(sourcesRoutes);
  await app.register(listingsRoutes);
  if (config.importToken) await app.register(importRoutes, { token: config.importToken });
  return app;
}
