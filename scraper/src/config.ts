import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseEnv } from "node:util";

const API_PREFIX = "/ro-housing-api";
export const IMPORT_ROUTE = "/api/import";
const MIN_IMPORT_TOKEN_LENGTH = 32;
export const DEFAULT_REFRESH_URL = "http://127.0.0.1:3000";

export interface RefreshConfig {
  url: string;
  token: string | undefined;
  settingsFile: string;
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

function refreshSettingsFile(env: NodeJS.ProcessEnv = process.env): string {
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
