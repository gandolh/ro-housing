import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { createHash, timingSafeEqual } from "node:crypto";
import { createWardClient, wardAuth } from "../../vendor/ward/ward-auth.js";
import { API_PREFIX, AUTH_ROUTE_PREFIX, IMPORT_ROUTE, SESSION_COOKIE, WEB_BASE, type Config } from "../config.ts";
import { db } from "../db/index.ts";
import { openAccounts, USER_ROLE } from "./accounts.ts";

function isUnder(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

export function tokenDigest(token: string): Buffer {
  return createHash("sha256").update(token, "utf8").digest();
}

export function bearerMatches(header: string | undefined, expected: Buffer): boolean {
  const token = /^Bearer\s+(\S+)\s*$/i.exec(header ?? "")?.[1];
  return token !== undefined && timingSafeEqual(tokenDigest(token), expected);
}

const PUBLIC_ROUTES: readonly string[] = ["GET /api/health"];

export type AuthOptions = Pick<Config, "publicOrigin" | "ward" | "trustedProxies" | "importToken">;

const authentication: FastifyPluginAsync<AuthOptions> = async (app, options) => {
  const accounts = openAccounts(db);
  const importDigest = options.importToken === undefined ? undefined : tokenDigest(options.importToken);
  const ward = options.ward && (await createWardClient(options.ward));
  await app.register(wardAuth, {
    accounts,
    cookieName: SESSION_COOKIE,
    cookiePath: API_PREFIX,
    publicOrigin: options.publicOrigin,
    routePrefix: AUTH_ROUTE_PREFIX,
    publicRoutes: PUBLIC_ROUTES,
    allowRename: false,
    isPublic: (request) => {
      const [path = ""] = request.url.split("?");
      if (request.method === "POST" && path === IMPORT_ROUTE) {
        return importDigest !== undefined && bearerMatches(request.headers.authorization, importDigest);
      }
      if (isUnder(path, "/api") || isUnder(path, AUTH_ROUTE_PREFIX)) return false;
      return true;
    },
    trustedProxies: options.trustedProxies,
    ...(ward && {
      ward: {
        client: ward,
        loginPath: `${WEB_BASE}login`,
        settingsPath: `${WEB_BASE}account`,
        afterSignInPath: WEB_BASE,
        roleFor: () => USER_ROLE,
      },
    }),
  });
};

export const auth = fp(authentication, { name: "auth" });
