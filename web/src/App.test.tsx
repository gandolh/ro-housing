import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Source } from "./api.ts";
import { App } from "./App.tsx";

function storia(over: Partial<Source> = {}): Source {
  return {
    id: "storia",
    displayName: "storia.ro",
    lastRunAt: null,
    lastRunOk: null,
    lastRunCount: null,
    ...over,
  };
}

function apiPath(input: string): string {
  const path = input.split("?")[0]!;
  if (!path.startsWith("/ro-housing-api/")) throw new Error(`no /ro-housing-api prefix: ${input}`);
  return path.slice("/ro-housing-api".length);
}

function mockApi(routes: Record<string, () => unknown>) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      const key = `${init?.method ?? "GET"} ${apiPath(input)}`;
      calls.push(key);
      const handler = routes[key];
      if (!handler) throw new Error(`unexpected ${key}`);
      return new Response(JSON.stringify(handler()), { status: 200 });
    }),
  );
  return calls;
}

beforeEach(() => {
  vi.unstubAllGlobals();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("<App>", () => {
  it("is one screen: the listings search, no tabs and no Refresh button", async () => {
    const calls = mockApi({
      "GET /api/listings": () => [],
      "GET /api/sources": () => [storia()],
    });
    render(<App />);

    expect(await screen.findByRole("searchbox", { name: "Search" })).toBeInTheDocument();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Refresh" })).not.toBeInTheDocument();
    expect(calls.some((c) => c.includes("/api/saved"))).toBe(false);
  });
});
