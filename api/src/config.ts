import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { wardClientOptionsFromEnv, type WardClientOptions } from "../vendor/ward/ward-auth.js";

export const REPO_ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const ENV_FILE = `${REPO_ROOT}.env`;

export const API_PREFIX = "/ro-housing-api";
export const WEB_BASE = "/ro-housing/";
export const AUTH_ROUTE_PREFIX = "/auth";
export const WARD_CALLBACK_PATH = `${API_PREFIX}${AUTH_ROUTE_PREFIX}/ward/callback`;
export const SESSION_COOKIE = "ro_housing_session";
export const DEFAULT_PUBLIC_ORIGIN = "http://127.0.0.1:5173";
export const DEFAULT_PORT = 3000;
export const IMPORT_ROUTE = "/api/import";
const MIN_IMPORT_TOKEN_LENGTH = 32;

export interface Config {
  host: string;
  port: number;
  webOrigins: string | undefined;
  chromiumDisableDevShm: boolean;
  issuesDisabled: boolean;
  publicOrigin: string;
  ward: WardClientOptions | undefined;
  trustedProxies: string[];
  wicket: { url: string; token: string } | undefined;
  importToken: string | undefined;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

const set = (value: string | undefined): string | undefined => {
  const v = value?.trim();
  return v ? v : undefined;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const problems: string[] = [];

  const portText = set(env.PORT);
  const port = portText === undefined ? DEFAULT_PORT : Number(portText);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    problems.push("PORT must be a port number (1-65535).");
  }

  const publicOrigin = set(env.PUBLIC_ORIGIN) ?? DEFAULT_PUBLIC_ORIGIN;
  if (!URL.canParse(publicOrigin) || new URL(publicOrigin).origin !== publicOrigin) {
    problems.push("PUBLIC_ORIGIN must be a bare origin such as https://example.com: no path and no trailing slash.");
  }

  let ward: WardClientOptions | undefined;
  try {
    ward = wardClientOptionsFromEnv(env);
  } catch (error) {
    problems.push(
      `${error instanceof Error ? error.message : String(error)}. Set all of them, or leave WARD_OIDC_ISSUER empty for local accounts only.`,
    );
  }
  if (ward && (!URL.canParse(ward.redirectUri) || new URL(ward.redirectUri).pathname !== WARD_CALLBACK_PATH)) {
    problems.push(
      `WARD_OIDC_REDIRECT_URI must be the callback as the browser reaches it: the app's origin, then ${WARD_CALLBACK_PATH}.`,
    );
  }

  const wicketUrl = set(env.WICKET_URL);
  const wicketToken = set(env.WICKET_TOKEN);
  if (wicketUrl && !/^https?:$/.test(URL.canParse(wicketUrl) ? new URL(wicketUrl).protocol : "")) {
    problems.push("WICKET_URL must be Wicket's API base, such as https://example.com/wicket-api.");
  }

  const importToken = set(env.RO_HOUSING_IMPORT_TOKEN);
  if (importToken !== undefined && importToken.length < MIN_IMPORT_TOKEN_LENGTH) {
    problems.push(
      `RO_HOUSING_IMPORT_TOKEN must be at least ${MIN_IMPORT_TOKEN_LENGTH} characters, or empty to leave the import off.`,
    );
  }

  if (problems.length > 0) throw new ConfigError(problems.join("\n"));
  return {
    host: set(env.HOST) ?? "127.0.0.1",
    port,
    webOrigins: set(env.WEB_ORIGINS),
    chromiumDisableDevShm: env.CHROMIUM_DISABLE_DEV_SHM === "1",
    issuesDisabled: env.RO_HOUSING_DISABLE_ISSUES === "1",
    publicOrigin,
    ward,
    trustedProxies: (env.AUTH_TRUSTED_PROXIES ?? "")
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry !== ""),
    wicket: wicketUrl && wicketToken ? { url: wicketUrl, token: wicketToken } : undefined,
    importToken,
  };
}

function pathFrom(value: string | undefined, fallback: string): string {
  const v = value?.trim();
  if (!v) return fallback;
  if (v === ":memory:" || isAbsolute(v)) return v;
  return resolve(REPO_ROOT, v);
}

export function databasePath(env: NodeJS.ProcessEnv = process.env): string {
  return pathFrom(env.RO_HOUSING_DB, join(REPO_ROOT, "data", "ro-housing.db"));
}

export function issuesDir(env: NodeJS.ProcessEnv = process.env): string {
  return pathFrom(env.RO_HOUSING_ISSUES_DIR, join(REPO_ROOT, "issues"));
}

export function loadSeedConfig(env: NodeJS.ProcessEnv = process.env): {
  username: string | undefined;
  password: string | undefined;
} {
  return { username: set(env.SEED_USERNAME), password: env.SEED_PASSWORD || undefined };
}

export const DEFAULT_REFRESH_URL = `http://127.0.0.1:${DEFAULT_PORT}`;

export interface RefreshConfig {
  url: string;
  token: string | undefined;
  settingsFile: string;
}

export function refreshSettingsFile(env: NodeJS.ProcessEnv = process.env): string {
  return join(set(env.HOME) ?? homedir(), ".config", "ro-housing", "env");
}

function readIfThere(path: string): string | undefined {
  try {
    return readFileSync(path, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw err;
  }
}

export function loadRefreshConfig(
  env: NodeJS.ProcessEnv = process.env,
  read: (path: string) => string | undefined = readIfThere,
): RefreshConfig {
  const settingsFile = refreshSettingsFile(env);
  let text: string | undefined;
  try {
    text = read(settingsFile);
  } catch (err) {
    throw new ConfigError(`Cannot read ${settingsFile}: ${(err as NodeJS.ErrnoException).code ?? String(err)}.`);
  }
  const file = text === undefined ? {} : parseEnv(text);
  const problems: string[] = [];

  const url = (set(env.RO_HOUSING_URL) ?? set(file.RO_HOUSING_URL) ?? DEFAULT_REFRESH_URL).replace(/\/+$/, "");
  if (!/^https?:$/.test(URL.canParse(url) ? new URL(url).protocol : "")) {
    problems.push(
      `RO_HOUSING_URL must be the API's address, such as ${DEFAULT_REFRESH_URL} or https://example.com${API_PREFIX}.`,
    );
  }

  const token = set(env.RO_HOUSING_IMPORT_TOKEN) ?? set(file.RO_HOUSING_IMPORT_TOKEN);
  if (token !== undefined && token.length < MIN_IMPORT_TOKEN_LENGTH) {
    problems.push(`RO_HOUSING_IMPORT_TOKEN must be at least ${MIN_IMPORT_TOKEN_LENGTH} characters.`);
  }

  if (problems.length > 0) throw new ConfigError(problems.join("\n"));
  return { url, token, settingsFile };
}

export function invocationDir(env: NodeJS.ProcessEnv = process.env): string {
  return set(env.INIT_CWD) ?? process.cwd();
}

export function loadEnvFile(path: string = ENV_FILE): void {
  try {
    process.loadEnvFile(path);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
}
