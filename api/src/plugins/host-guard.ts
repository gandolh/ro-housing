import type { FastifyInstance, FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";

export const DEFAULT_HOSTNAMES = ["localhost", "127.0.0.1", "[::1]"];

function normalizeHostname(name: string): string {
  const lower = name.trim().toLowerCase();
  return lower.includes(":") && !lower.startsWith("[") ? `[${lower}]` : lower;
}

export function allowedHostnames(bindHost: string | undefined, publicOrigin?: string): Set<string> {
  const names = new Set(DEFAULT_HOSTNAMES);
  if (bindHost && bindHost.trim().length > 0) names.add(normalizeHostname(bindHost));
  if (publicOrigin && URL.canParse(publicOrigin)) {
    names.add(normalizeHostname(new URL(publicOrigin).hostname));
  }
  return names;
}

export function hostnameOf(host: string | undefined): string | undefined {
  if (host === undefined) return undefined;
  const m = /^(\[[0-9a-f:.]+\]|[^\s:[\]/@]+)(?::\d*)?$/i.exec(host.trim());
  return m?.[1]?.toLowerCase();
}

export function hostAllowed(host: string | undefined, allowed: ReadonlySet<string>): boolean {
  const name = hostnameOf(host);
  return name !== undefined && allowed.has(name);
}

export function refuseOtherHosts(
  app: FastifyInstance,
  allowed: ReadonlySet<string> = allowedHostnames(undefined),
): void {
  app.addHook("onRequest", async (req, reply) => {
    if (hostAllowed(req.headers.host, allowed)) return;
    req.log.warn({ host: req.headers.host, url: req.url }, "refused another host");
    return reply.code(403).send({ error: "requests for other host names are refused" });
  });
}

export interface HostGuardOptions {
  allowed: ReadonlySet<string>;
}

const guard: FastifyPluginAsync<HostGuardOptions> = async (app, { allowed }) => {
  refuseOtherHosts(app, allowed);
};

export const hostGuard = fp(guard, { name: "host-guard" });
