import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ConfigError, databasePath, ENV_FILE, loadConfig, loadEnvFile, loadSeedConfig, REPO_ROOT } from "./config.ts";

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
      publicOrigin: "http://127.0.0.1:5173",
      ward: undefined,
      trustedProxies: [],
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

  it("ignores the Wicket settings a stack may still pass", () => {
    const config = loadConfig({ WICKET_URL: "wicket-api", WICKET_TOKEN: "not-a-real-token" });
    expect(config).not.toHaveProperty("wicket");
  });

  it("reads the container’s settings", () => {
    const config = loadConfig({
      HOST: "0.0.0.0",
      PORT: "8809",
      WEB_ORIGINS: " http://localhost:4000 ",
      PUBLIC_ORIGIN: "https://example.com",
      AUTH_TRUSTED_PROXIES: " 172.16.0.0/12, ,10.0.2.0/24",
      ...WARD,
    });
    expect(config).toMatchObject({
      host: "0.0.0.0",
      port: 8809,
      webOrigins: "http://localhost:4000",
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

describe("databasePath", () => {
  it("defaults to data/ at the repo root", () => {
    expect(databasePath({})).toBe(join(REPO_ROOT, "data", "ro-housing.db"));
  });

  it("take an absolute path as it is, a relative one from the repo root, and :memory: for tests", () => {
    expect(databasePath({ RO_HOUSING_DB: "/srv/ro.db" })).toBe("/srv/ro.db");
    expect(databasePath({ RO_HOUSING_DB: "tmp/x.db" })).toBe(join(REPO_ROOT, "tmp", "x.db"));
    expect(databasePath({ RO_HOUSING_DB: ":memory:" })).toBe(":memory:");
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
