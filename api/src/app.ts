import { serializerCompiler, validatorCompiler } from "@fastify/type-provider-zod";
import Fastify, { type FastifyInstance, type FastifyServerOptions } from "fastify";
import { issuesDir, type Config } from "./config.ts";
import { stripApiPrefix } from "./lib/api-prefix.ts";
import type { WicketClient } from "./lib/wicket.ts";
import { auth } from "./plugins/auth.ts";
import { errors } from "./plugins/errors.ts";
import { allowedHostnames, hostGuard } from "./plugins/host-guard.ts";
import { originGuard, webOrigins } from "./plugins/origin-guard.ts";
import { shutdown } from "./plugins/shutdown.ts";
import { healthRoutes } from "./features/health/index.ts";
import { importRoutes } from "./features/import/index.ts";
import { issuesRoutes } from "./features/issues/index.ts";
import { listingsRoutes } from "./features/listings/index.ts";
import { refreshRoutes } from "./features/refresh/index.ts";
import { fillRoutes, savedRoutes } from "./features/saved/index.ts";
import { sourcesRoutes } from "./features/sources/index.ts";

type ServerOptions = Pick<FastifyServerOptions, "logger" | "keepAliveTimeout">;

export interface BuildAppOptions {
  server?: ServerOptions;
  wicket?: WicketClient;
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
  await app.register(refreshRoutes);
  if (config.importToken) await app.register(importRoutes, { token: config.importToken });
  if (!config.issuesDisabled) await app.register(issuesRoutes, { dir: issuesDir() });
  await app.register(savedRoutes, { fillable: options.wicket !== undefined });
  if (options.wicket) await app.register(fillRoutes, { wicket: options.wicket });
  return app;
}
