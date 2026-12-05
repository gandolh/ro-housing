import { API_BASE } from "./base.ts";

export interface Source {
  id: string;
  displayName: string;
  lastRunAt: number | null;
  lastRunOk: boolean | null;
  lastRunCount: number | null;
}

export interface Listing {
  id: number;
  sourceId: string;
  sourceUid: string;
  url: string;
  title: string | null;
  priceEur: number | null;
  pricePlusVat: boolean;
  rooms: number | null;
  sqm: number | null;
  location: string | null;
  firstSeen: number;
  lastSeen: number;
  starred: boolean;
  gone: boolean;
  history: { observedAt: number; priceEur: number | null }[];
}

class ApiError extends Error {
  status: number;
  payload: { error?: string } | null;

  constructor(status: number, payload: { error?: string } | null) {
    super(payload?.error ?? `HTTP ${status}`);
    this.status = status;
    this.payload = payload;
  }
}

const UNREACHABLE = "Can't reach the API: is it running?";

export function apiErrorMessage(err: unknown): string {
  if (err instanceof TypeError) return UNREACHABLE;
  if (err instanceof ApiError) {
    const proxy = !err.payload && (err.status === 500 || (err.status >= 502 && err.status <= 504));
    if (proxy) return UNREACHABLE;
  }
  const text = err instanceof Error ? err.message : String(err);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const unauthorizedListeners = new Set<() => void>();

export function onUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${API_BASE}${path}`, init);
}

async function jsonOrApiError<T>(res: Response): Promise<T> {
  if (res.ok) return (await res.json()) as T;
  if (res.status === 401) for (const listener of unauthorizedListeners) listener();
  let payload: { error?: string } | null;
  try {
    payload = (await res.json()) as { error?: string };
  } catch {
    payload = null;
  }
  throw new ApiError(res.status, payload);
}

export const api = {
  listSources: () => apiFetch("/api/sources").then(jsonOrApiError<Source[]>),
  listListings: (params: {
    q?: string;
    maxPrice?: number;
    rooms?: string;
    source?: string;
    starred?: boolean;
    sort?: "newest" | "priceAsc" | "priceDesc" | "ppsqmAsc";
  }) => {
    const q = new URLSearchParams();
    if (params.q) q.set("q", params.q);
    if (params.maxPrice !== undefined) q.set("maxPrice", String(params.maxPrice));
    if (params.rooms) q.set("rooms", params.rooms);
    if (params.source) q.set("source", params.source);
    if (params.starred) q.set("starred", "1");
    if (params.sort) q.set("sort", params.sort);
    return apiFetch(`/api/listings?${q}`).then(jsonOrApiError<Listing[]>);
  },
  setStar: async (id: number, starred: boolean) => {
    const res = await apiFetch(`/api/listings/${id}/star`, { method: starred ? "PUT" : "DELETE" });
    if (!res.ok) await jsonOrApiError<never>(res);
  },
};
