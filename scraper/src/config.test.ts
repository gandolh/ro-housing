import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ConfigError, DEFAULT_REFRESH_URL, invocationDir, loadRefreshConfig } from "./config.ts";

const REPO_ENV_FILE = fileURLToPath(new URL("../../.env", import.meta.url));

describe("loadRefreshConfig", () => {
  const TOKEN_FROM_ENV = "made-up-refresh-token-from-env-01";
  const TOKEN_FROM_FILE = "made-up-refresh-token-from-file-1";
  let home = "";
  let file = "";

  const writeSettings = (text: string) => {
    mkdirSync(join(home, ".config", "ro-housing"), { recursive: true });
    writeFileSync(file, text);
  };

  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), "ro-housing-home-"));
    file = join(home, ".config", "ro-housing", "env");
  });
  afterEach(() => {
    rmSync(home, { recursive: true, force: true });
  });

  it("falls back to the local API with no token when there is no settings file", () => {
    expect(loadRefreshConfig({ HOME: home })).toEqual({
      url: DEFAULT_REFRESH_URL,
      token: undefined,
      settingsFile: file,
    });
    expect(DEFAULT_REFRESH_URL).toBe("http://127.0.0.1:3000");
  });

  it("takes the settings file over the default", () => {
    writeSettings(
      `# ro-housing\nRO_HOUSING_URL=https://example.com/ro-housing-api/\nRO_HOUSING_IMPORT_TOKEN="${TOKEN_FROM_FILE}"\n`,
    );
    expect(loadRefreshConfig({ HOME: home })).toEqual({
      url: "https://example.com/ro-housing-api",
      token: TOKEN_FROM_FILE,
      settingsFile: file,
    });
  });

  it("takes the environment over the settings file, one key at a time", () => {
    writeSettings(`RO_HOUSING_URL=https://example.com/ro-housing-api\nRO_HOUSING_IMPORT_TOKEN=${TOKEN_FROM_FILE}\n`);
    expect(loadRefreshConfig({ HOME: home, RO_HOUSING_URL: "http://127.0.0.1:3138" })).toMatchObject({
      url: "http://127.0.0.1:3138",
      token: TOKEN_FROM_FILE,
    });
    expect(loadRefreshConfig({ HOME: home, RO_HOUSING_IMPORT_TOKEN: TOKEN_FROM_ENV })).toMatchObject({
      url: "https://example.com/ro-housing-api",
      token: TOKEN_FROM_ENV,
    });
    expect(loadRefreshConfig({ HOME: home, RO_HOUSING_URL: " ", RO_HOUSING_IMPORT_TOKEN: "" })).toMatchObject({
      url: "https://example.com/ro-housing-api",
      token: TOKEN_FROM_FILE,
    });
  });

  it("reads the settings file under HOME and never the repo's .env", () => {
    const read: string[] = [];
    loadRefreshConfig({ HOME: home }, (path) => {
      read.push(path);
      return undefined;
    });
    expect(read).toEqual([file]);
    expect(read).not.toContain(REPO_ENV_FILE);
    expect(file.startsWith(home)).toBe(true);
  });

  it("leaves process.env as it was", () => {
    writeSettings(`RO_HOUSING_URL=https://example.com/ro-housing-api\nRO_HOUSING_TEST_REFRESH_KEY=x\n`);
    loadRefreshConfig({ HOME: home });
    expect(process.env.RO_HOUSING_TEST_REFRESH_KEY).toBeUndefined();
  });

  it("names a bad address or a short token, without echoing the token", () => {
    const short = TOKEN_FROM_ENV.slice(2);
    let error: unknown;
    try {
      loadRefreshConfig({ HOME: home, RO_HOUSING_URL: "example.com/ro-housing-api", RO_HOUSING_IMPORT_TOKEN: short });
    } catch (err) {
      error = err;
    }
    expect(error).toBeInstanceOf(ConfigError);
    expect((error as Error).message).toMatch(/RO_HOUSING_URL/);
    expect((error as Error).message).toMatch(/RO_HOUSING_IMPORT_TOKEN/);
    expect((error as Error).message).not.toContain(short);
    expect(() => loadRefreshConfig({ HOME: home, RO_HOUSING_URL: "ftp://example.com" })).toThrow(ConfigError);
  });

  it("turns an unreadable settings file into a ConfigError naming it", () => {
    mkdirSync(file, { recursive: true });
    expect(() => loadRefreshConfig({ HOME: home })).toThrow(file);
    expect(() => loadRefreshConfig({ HOME: home })).toThrow(ConfigError);
  });
});

describe("invocationDir", () => {
  it("is where npm was started, else the current folder", () => {
    expect(invocationDir({ INIT_CWD: "/somewhere/ro-housing" })).toBe("/somewhere/ro-housing");
    expect(invocationDir({ INIT_CWD: " " })).toBe(process.cwd());
    expect(invocationDir({})).toBe(process.cwd());
  });
});
