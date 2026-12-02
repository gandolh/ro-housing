import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ConfigError,
  databasePath,
  DEFAULT_REFRESH_URL,
  ENV_FILE,
  invocationDir,
  issuesDir,
  loadConfig,
  loadEnvFile,
  loadRefreshConfig,
  loadSeedConfig,
  REPO_ROOT,
} from "./config.ts";

const WARD = {
  WARD_OIDC_ISSUER: "https://example.com/ward-api/oidc",
  WARD_OIDC_CLIENT_ID: "ro-housing",
  WARD_OIDC_CLIENT_KEY: "not-a-real-key",
  WARD_OIDC_REDIRECT_URI: "https://example.com/ro-housing-api/auth/ward/callback",
};

describe("loadConfig", () => {
  it("defaults to local development: 127.0.0.1:3000, the Vite origin, no Ward", () => {
    expect(loadConfig({})).toEqual({
      host: "127.0.0.1",
      port: 3000,
      webOrigins: undefined,
      chromiumDisableDevShm: false,
      issuesDisabled: false,
      publicOrigin: "http://127.0.0.1:5173",
      ward: undefined,
      trustedProxies: [],
      wicket: undefined,
      importToken: undefined,
    });
  });

  it("turns the import on only with a token of 32 characters or more, and never echoes it", () => {
    const good = "a-made-up-import-token-of-32-chs";
    expect(good).toHaveLength(32);
    expect(loadConfig({}).importToken).toBeUndefined();
    expect(loadConfig({ RO_HOUSING_IMPORT_TOKEN: "" }).importToken).toBeUndefined();
    expect(loadConfig({ RO_HOUSING_IMPORT_TOKEN: "   " }).importToken).toBeUndefined();
    expect(loadConfig({ RO_HOUSING_IMPORT_TOKEN: good }).importToken).toBe(good);
    expect(loadConfig({ RO_HOUSING_IMPORT_TOKEN: ` ${good} ` }).importToken).toBe(good);

    const short = good.slice(1);
    let error: unknown;
    try {
      loadConfig({ RO_HOUSING_IMPORT_TOKEN: short });
    } catch (err) {
      error = err;
    }
    expect(error).toBeInstanceOf(ConfigError);
    expect((error as Error).message).toMatch(/RO_HOUSING_IMPORT_TOKEN/);
    expect((error as Error).message).not.toContain(short);
  });

  it("turns the Report button's routes off only with RO_HOUSING_DISABLE_ISSUES=1", () => {
    expect(loadConfig({}).issuesDisabled).toBe(false);
    expect(loadConfig({ RO_HOUSING_DISABLE_ISSUES: "1" }).issuesDisabled).toBe(true);
    expect(loadConfig({ RO_HOUSING_DISABLE_ISSUES: "0" }).issuesDisabled).toBe(false);
    expect(loadConfig({ RO_HOUSING_DISABLE_ISSUES: "true" }).issuesDisabled).toBe(false);
  });

  it("turns Fill the gaps on only with both Wicket settings", () => {
    const both = { WICKET_URL: "https://example.com/wicket-api", WICKET_TOKEN: "not-a-real-token" };
    expect(loadConfig(both).wicket).toEqual({ url: both.WICKET_URL, token: both.WICKET_TOKEN });
    expect(loadConfig({ WICKET_URL: both.WICKET_URL }).wicket).toBeUndefined();
    expect(loadConfig({ WICKET_TOKEN: both.WICKET_TOKEN, WICKET_URL: " " }).wicket).toBeUndefined();
    expect(() => loadConfig({ ...both, WICKET_URL: "wicket-api" })).toThrow(/WICKET_URL/);
  });

  it("reads the container’s settings", () => {
    const config = loadConfig({
      HOST: "0.0.0.0",
      PORT: "8809",
      WEB_ORIGINS: " http://localhost:4000 ",
      CHROMIUM_DISABLE_DEV_SHM: "1",
      PUBLIC_ORIGIN: "https://example.com",
      AUTH_TRUSTED_PROXIES: " 172.16.0.0/12, ,10.0.2.0/24",
      ...WARD,
    });
    expect(config).toMatchObject({
      host: "0.0.0.0",
      port: 8809,
      webOrigins: "http://localhost:4000",
      chromiumDisableDevShm: true,
      publicOrigin: "https://example.com",
      trustedProxies: ["172.16.0.0/12", "10.0.2.0/24"],
    });
    expect(config.ward?.clientId).toBe("ro-housing");
  });

  it("names every bad variable at once", () => {
    let error: unknown;
    try {
      loadConfig({ PORT: "eighty", PUBLIC_ORIGIN: "https://example.com/ro-housing/" });
    } catch (err) {
      error = err;
    }
    expect(error).toBeInstanceOf(ConfigError);
    expect((error as Error).message).toMatch(/PORT/);
    expect((error as Error).message).toMatch(/PUBLIC_ORIGIN/);
  });

  it("refuses half the Ward settings, or a callback outside the API prefix", () => {
    expect(() => loadConfig({ WARD_OIDC_ISSUER: WARD.WARD_OIDC_ISSUER })).toThrow(ConfigError);
    expect(() => loadConfig({ ...WARD, WARD_OIDC_REDIRECT_URI: "https://example.com/auth/ward/callback" })).toThrow(
      /ro-housing-api\/auth\/ward\/callback/,
    );
  });
});

describe("databasePath and issuesDir", () => {
  it("default to data/ and issues/ at the repo root", () => {
    expect(databasePath({})).toBe(join(REPO_ROOT, "data", "ro-housing.db"));
    expect(issuesDir({ RO_HOUSING_ISSUES_DIR: "  " })).toBe(join(REPO_ROOT, "issues"));
  });

  it("take an absolute path as it is, a relative one from the repo root, and :memory: for tests", () => {
    expect(databasePath({ RO_HOUSING_DB: "/srv/ro.db" })).toBe("/srv/ro.db");
    expect(databasePath({ RO_HOUSING_DB: "tmp/x.db" })).toBe(join(REPO_ROOT, "tmp", "x.db"));
    expect(databasePath({ RO_HOUSING_DB: ":memory:" })).toBe(":memory:");
    expect(issuesDir({ RO_HOUSING_ISSUES_DIR: "/data/issues" })).toBe("/data/issues");
  });
});

describe("loadSeedConfig", () => {
  it("reads the name and password the seed command was given, and leaves the rest to the prompt", () => {
    expect(loadSeedConfig({})).toEqual({ username: undefined, password: undefined });
    expect(loadSeedConfig({ SEED_USERNAME: " owner ", SEED_PASSWORD: " a pass " })).toEqual({
      username: "owner",
      password: " a pass ",
    });
    expect(loadSeedConfig({ SEED_USERNAME: "  ", SEED_PASSWORD: "" })).toEqual({
      username: undefined,
      password: undefined,
    });
  });
});

describe("loadEnvFile", () => {
  it("finds the repo root from where config.ts sits", () => {
    expect(existsSync(join(REPO_ROOT, ".env.example"))).toBe(true);
    expect(ENV_FILE).toBe(join(REPO_ROOT, ".env"));
  });

  it("reads the keys the environment leaves unset, and treats a missing file as fine", () => {
    const dir = mkdtempSync(join(tmpdir(), "ro-housing-env-"));
    const key = "RO_HOUSING_TEST_ENV_KEY";
    try {
      writeFileSync(join(dir, ".env"), `${key}=from-file\n`);
      loadEnvFile(join(dir, ".env"));
      expect(process.env[key]).toBe("from-file");
      expect(() => loadEnvFile(join(dir, "missing.env"))).not.toThrow();
    } finally {
      delete process.env[key];
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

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
    expect(read).not.toContain(ENV_FILE);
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
