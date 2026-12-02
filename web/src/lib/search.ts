export const SORTS = ["newest", "priceAsc", "priceDesc", "ppsqmAsc"] as const;
export type SearchSort = (typeof SORTS)[number];

const ROOM_CHOICES = ["1", "2", "3", "4"] as const;
export type RoomChoice = (typeof ROOM_CHOICES)[number];

export interface Search {
  q: string;
  maxPrice: string;
  rooms: RoomChoice[];
  source: string;
  sort: SearchSort;
}

export const EMPTY_SEARCH: Search = { q: "", maxPrice: "", rooms: [], source: "", sort: "newest" };

export const STORAGE_KEY = "ro-housing.search";

const isSort = (v: unknown): v is SearchSort => SORTS.some((s) => s === v);
const isRoom = (v: unknown): v is RoomChoice => ROOM_CHOICES.some((r) => r === v);

export function cleanPrice(value: unknown): string {
  const n = typeof value === "string" || typeof value === "number" ? Number(value) : NaN;
  return Number.isFinite(n) && n > 0 ? String(n) : "";
}

function clean(raw: { q?: unknown; maxPrice?: unknown; rooms?: unknown; source?: unknown; sort?: unknown }): Search {
  const rooms = Array.isArray(raw.rooms) ? raw.rooms.map(String).filter(isRoom) : [];
  return {
    q: typeof raw.q === "string" ? raw.q : "",
    maxPrice: cleanPrice(raw.maxPrice),
    rooms: ROOM_CHOICES.filter((r) => rooms.includes(r)),
    source: typeof raw.source === "string" ? raw.source : "",
    sort: isSort(raw.sort) ? raw.sort : "newest",
  };
}

const KEYS = ["q", "maxPrice", "rooms", "source", "sort"] as const;

export function searchFromQuery(query: string): Search | null {
  const params = new URLSearchParams(query);
  if (!KEYS.some((k) => params.has(k))) return null;
  return clean({
    q: params.get("q") ?? "",
    maxPrice: params.get("maxPrice"),
    rooms: (params.get("rooms") ?? "").split(","),
    source: params.get("source") ?? "",
    sort: params.get("sort"),
  });
}

export function searchToQuery(search: Search): string {
  const params = new URLSearchParams();
  if (search.q.trim() !== "") params.set("q", search.q.trim());
  if (search.maxPrice !== "") params.set("maxPrice", search.maxPrice);
  if (search.rooms.length > 0) params.set("rooms", search.rooms.join(","));
  if (search.source !== "") params.set("source", search.source);
  if (search.sort !== "newest") params.set("sort", search.sort);
  const text = params.toString();
  return text === "" ? "" : `?${text}`;
}

export function loadSearch(query: string, storage: () => Storage = () => window.localStorage): Search {
  const fromAddress = searchFromQuery(query);
  if (fromAddress) return fromAddress;
  try {
    const text = storage().getItem(STORAGE_KEY);
    if (text !== null) {
      const parsed: unknown = JSON.parse(text);
      if (typeof parsed === "object" && parsed !== null) return clean(parsed);
    }
  } catch {
    return EMPTY_SEARCH;
  }
  return EMPTY_SEARCH;
}

export function rememberSearch(search: Search, storage: () => Storage = () => window.localStorage): void {
  try {
    storage().setItem(STORAGE_KEY, JSON.stringify(search));
  } catch {
    return;
  }
}

export function isEmptySearch(search: Search): boolean {
  return searchToQuery(search) === "";
}

export function listingParams(search: Search): {
  q?: string;
  maxPrice?: number;
  rooms?: string;
  source?: string;
  sort: SearchSort;
} {
  return {
    q: search.q.trim() || undefined,
    maxPrice: search.maxPrice === "" ? undefined : Number(search.maxPrice),
    rooms: search.rooms.length > 0 ? search.rooms.join(",") : undefined,
    source: search.source || undefined,
    sort: search.sort,
  };
}
