import { describe, expect, it } from "vitest";
import type { Source } from "../api.ts";
import { EMPTY_SEARCH, type Search } from "./search.ts";
import { buildRefreshPrompt } from "./refreshPrompt.ts";

const at = new Date(2026, 11, 1, 21, 4).getTime();

function source(over: Partial<Source>): Source {
  return {
    id: "storia",
    displayName: "storia.ro",
    searchUrl: null,
    enabled: true,
    lastRunAt: at,
    lastRunOk: true,
    lastRunCount: 36,
    ...over,
  };
}

const search: Search = {
  q: "2 camere girocului",
  maxPrice: "110000",
  rooms: ["2", "3"],
  source: "",
  starred: false,
  sort: "newest",
};
const origin = "http://127.0.0.1:5198";
const base = "/ro-housing/";

describe("buildRefreshPrompt", () => {
  it("gives the exact text for the sample", () => {
    const text = buildRefreshPrompt(
      search,
      [source({}), source({ id: "foxfort", displayName: "foxfort.ro", lastRunOk: false, lastRunCount: 0 })],
      origin,
      base,
    );
    expect(text).toBe(
      [
        "Refresh ro-housing's listings. Work in my ro-housing checkout and follow docs/refresh.md.",
        "",
        'My search: words "2 camere girocului"; rooms 2, 3; max price 110000 €; source all.',
        "Results: http://127.0.0.1:5198/ro-housing/?q=2+camere+girocului&maxPrice=110000&rooms=2%2C3",
        "Last refresh: 2026-12-01 21:04.",
        "Sources on their last run:",
        "- storia.ro: ok, 36 listings, 2026-12-01 21:04",
        "- foxfort.ro: failed, 2026-12-01 21:04",
        "npm run refresh reads RO_HOUSING_URL and RO_HOUSING_IMPORT_TOKEN from ~/.config/ro-housing/env.",
      ].join("\n"),
    );
  });

  it("reads an empty search as none and any", () => {
    const text = buildRefreshPrompt(EMPTY_SEARCH, [source({})], origin, base);
    expect(text).toContain("My search: words none; rooms any; max price any; source all.");
    expect(text).toContain("Results: http://127.0.0.1:5198/ro-housing/\n");
  });

  it("names the chosen source and 4+ rooms", () => {
    const text = buildRefreshPrompt({ ...search, rooms: ["4"], source: "storia" }, [source({})], origin, base);
    expect(text).toContain("rooms 4+; max price 110000 €; source storia.ro.");
  });

  it("leaves a source that never ran out of the list", () => {
    const text = buildRefreshPrompt(
      EMPTY_SEARCH,
      [source({}), source({ id: "x", displayName: "never.ro", lastRunAt: null, lastRunOk: null, lastRunCount: null })],
      origin,
      base,
    );
    expect(text).not.toContain("never.ro");
    expect(text).toContain("- storia.ro: ok, 36 listings");
  });

  it("says never when no source has run", () => {
    const text = buildRefreshPrompt(
      EMPTY_SEARCH,
      [source({ lastRunAt: null, lastRunOk: null, lastRunCount: null })],
      origin,
      base,
    );
    expect(text).toContain("Last refresh: never.");
    expect(text).not.toContain("Sources on their last run");
  });

  it("holds nothing token-like", () => {
    const text = buildRefreshPrompt(search, [source({})], origin, base);
    expect(text).not.toMatch(/Bearer|[A-Za-z0-9_-]{32,}/);
    expect(text).not.toMatch(/IMPORT_TOKEN=/);
  });
});
