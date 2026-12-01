import type { FastifyInstance, FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";

export const DEFAULT_WEB_ORIGINS = ["http://127.0.0.1:5173", "http://localhost:5173"];

export function webOrigins(env: string | undefined, publicOrigin?: string): Set<string> {
  const list = env
    ?.split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter((o) => o.length > 0);
  const origins = new Set(list && list.length > 0 ? list : DEFAULT_WEB_ORIGINS);
  if (publicOrigin) origins.add(publicOrigin.replace(/\/+$/, ""));
  return origins;
}

export function originAllowed(origin: string | undefined, allowed: ReadonlySet<string>): boolean {
  return origin === undefined || allowed.has(origin);
}

export function refuseOtherOrigins(app: FastifyInstance, allowed: ReadonlySet<string> = webOrigins(undefined)): void {
  app.addHook("onRequest", async (req, reply) => {
    if (originAllowed(req.headers.origin, allowed)) return;
    req.log.warn({ origin: req.headers.origin, url: req.url }, "refused another origin");
    return reply.code(403).send({ error: "requests from other websites are refused" });
  });
}

export interface OriginGuardOptions {
  allowed: ReadonlySet<string>;
}

const guard: FastifyPluginAsync<OriginGuardOptions> = async (app, { allowed }) => {
  refuseOtherOrigins(app, allowed);
};

export const originGuard = fp(guard, { name: "origin-guard" });
