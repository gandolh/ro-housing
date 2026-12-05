/// <reference types="node" />
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { themeBootScript } from "../vendor/theme/theme.js";

async function load() {
  vi.resetModules();
  return import("./theme.ts");
}

const html = document.documentElement;

beforeEach(() => {
  localStorage.clear();
  delete html.dataset.theme;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("theme", () => {
  it("is light on a first visit", async () => {
    const { getTheme } = await load();
    expect(getTheme()).toBe("light");
    expect(html.dataset.theme).toBe("light");
  });

  it("keeps Dark across a reload", async () => {
    const first = await load();
    first.setTheme("dark");
    expect(html.dataset.theme).toBe("dark");
    delete html.dataset.theme;
    const next = await load();
    expect(next.getTheme()).toBe("dark");
    expect(html.dataset.theme).toBe("dark");
  });

  it("puts System on <html>, where CSS color-scheme follows the system live", async () => {
    const { setTheme } = await load();
    setTheme("system");
    expect(html.dataset.theme).toBe("system");
    expect(localStorage.getItem("ro-housing.theme")).toBe("system");
  });

  it("ignores a stored value that is not a theme", async () => {
    localStorage.setItem("ro-housing.theme", "sepia");
    localStorage.setItem("theme", "sepia");
    const { getTheme } = await load();
    expect(getTheme()).toBe("light");
    expect(localStorage.getItem("ro-housing.theme")).toBe("sepia");
  });

  it("prefers its own key over the bare theme", async () => {
    localStorage.setItem("ro-housing.theme", "light");
    localStorage.setItem("theme", "dark");
    const { getTheme } = await load();
    expect(getTheme()).toBe("light");
  });

  it("carries a bare dark over once, into its own key", async () => {
    localStorage.setItem("theme", "dark");
    expect((await load()).getTheme()).toBe("dark");
    expect(localStorage.getItem("ro-housing.theme")).toBe("dark");
    localStorage.setItem("theme", "light");
    expect((await load()).getTheme()).toBe("dark");
  });

  it("never writes the bare theme", async () => {
    localStorage.setItem("theme", "system");
    (await load()).setTheme("dark");
    expect(localStorage.getItem("theme")).toBe("system");
    localStorage.clear();
    (await load()).setTheme("light");
    expect(localStorage.getItem("theme")).toBeNull();
    expect(localStorage.getItem("ro-housing.theme")).toBe("light");
  });

  it("falls back to light when storage throws", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { getTheme } = await load();
    expect(getTheme()).toBe("light");
  });
});

describe("the boot script", () => {
  const script = themeBootScript({ app: "ro-housing", carryOverBareKey: true });
  const boot = () => new Function(script)();

  it("comes from the theme library, not an inline script in index.html", () => {
    const page = readFileSync(`${import.meta.dirname}/../index.html`, "utf8");
    expect(page).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/);
  });

  it("sets light when nothing is saved", () => {
    boot();
    expect(html.dataset.theme).toBe("light");
  });

  it("sets the saved choice before first paint", () => {
    localStorage.setItem("ro-housing.theme", "dark");
    boot();
    expect(html.dataset.theme).toBe("dark");
  });

  it("carries a bare dark over once and leaves the bare key alone", () => {
    localStorage.setItem("theme", "dark");
    boot();
    expect(html.dataset.theme).toBe("dark");
    expect(localStorage.getItem("ro-housing.theme")).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("prefers its own key over the bare theme", () => {
    localStorage.setItem("ro-housing.theme", "light");
    localStorage.setItem("theme", "dark");
    boot();
    expect(html.dataset.theme).toBe("light");
  });

  it("reads an unknown value as light", () => {
    localStorage.setItem("theme", "sepia");
    boot();
    expect(html.dataset.theme).toBe("light");
    expect(localStorage.getItem("ro-housing.theme")).toBeNull();
  });
});
