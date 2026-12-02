import { describe, expect, it } from "vitest";
import {
  EMPTY_SEARCH,
  STORAGE_KEY,
  isEmptySearch,
  listingParams,
  loadSearch,
  rememberSearch,
  searchFromQuery,
  searchToQuery,
  type Search,
} from "./search.ts";

const FULL: Search = {
  q: "2 camere Girocului",
  maxPrice: "95000",
  rooms: ["2", "3"],
  source: "storia",
  starred: false,
  sort: "priceAsc",
};

function memory(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  } as Storage;
}

const throwing = (): Storage => {
  throw new Error("blocked");
};

describe("the address", () => {
  it("round-trips a full search", () => {
    const query = searchToQuery(FULL);
    expect(query).toBe("?q=2+camere+Girocului&maxPrice=95000&rooms=2%2C3&source=storia&sort=priceAsc");
    expect(searchFromQuery(query)).toEqual(FULL);
  });

  it("keeps the Starred filter as starred=1", () => {
    expect(searchToQuery({ ...EMPTY_SEARCH, starred: true })).toBe("?starred=1");
    expect(searchFromQuery("?starred=1")).toEqual({ ...EMPTY_SEARCH, starred: true });
    expect(searchFromQuery("?starred=0")).toEqual(EMPTY_SEARCH);
    expect(isEmptySearch({ ...EMPTY_SEARCH, starred: true })).toBe(false);
  });

  it("writes nothing for the empty search and leaves defaults out", () => {
    expect(searchToQuery(EMPTY_SEARCH)).toBe("");
    expect(searchToQuery({ ...EMPTY_SEARCH, q: "fabric" })).toBe("?q=fabric");
    expect(isEmptySearch(EMPTY_SEARCH)).toBe(true);
    expect(isEmptySearch(FULL)).toBe(false);
  });

  it("is null without a search key, and drops bad values", () => {
    expect(searchFromQuery("")).toBeNull();
    expect(searchFromQuery("?other=1")).toBeNull();
    expect(searchFromQuery("?maxPrice=abc&rooms=2,9,x&sort=bogus")).toEqual({ ...EMPTY_SEARCH, rooms: ["2"] });
  });
});

describe("storage", () => {
  it("is used when the address has no search, and the address wins when it has one", () => {
    const storage = memory();
    rememberSearch(FULL, () => storage);
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(loadSearch("", () => storage)).toEqual(FULL);
    expect(loadSearch("?q=fabric", () => storage)).toEqual({ ...EMPTY_SEARCH, q: "fabric" });
  });

  it("survives storage that throws, and text that is not a search", () => {
    expect(loadSearch("", throwing)).toEqual(EMPTY_SEARCH);
    expect(() => rememberSearch(FULL, throwing)).not.toThrow();
    expect(loadSearch("", () => memory({ [STORAGE_KEY]: "{not json" }))).toEqual(EMPTY_SEARCH);
    expect(loadSearch("", () => memory({ [STORAGE_KEY]: "7" }))).toEqual(EMPTY_SEARCH);
  });
});

describe("listingParams", () => {
  it("turns a search into the API's query values", () => {
    expect(listingParams(FULL)).toEqual({
      q: "2 camere Girocului",
      maxPrice: 95000,
      rooms: "2,3",
      source: "storia",
      sort: "priceAsc",
    });
    expect(listingParams(EMPTY_SEARCH)).toEqual({ sort: "newest" });
    expect(listingParams({ ...EMPTY_SEARCH, starred: true })).toEqual({ starred: true, sort: "newest" });
  });
});
