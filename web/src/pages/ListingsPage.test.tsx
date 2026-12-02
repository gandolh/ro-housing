import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Listing, Source } from "../api.ts";
import { ListingsPage } from "./ListingsPage.tsx";

const DAY = 86_400_000;
const RUN = Date.UTC(2026, 9, 27, 12, 0);

function source(over: Partial<Source>): Source {
  return {
    id: "storia",
    displayName: "storia.ro",
    searchUrl: "https://www.storia.ro/ro/rezultate/vanzare/apartament/timis/timisoara",
    enabled: true,
    lastRunAt: RUN,
    lastRunOk: true,
    lastRunCount: null,
    ...over,
  };
}

function listing(id: number, title: string, sourceId: string, lastSeen: number): Listing {
  return {
    id,
    sourceId,
    sourceUid: `uid-${id}`,
    url: `https://example.test/${id}`,
    title,
    priceEur: 90000,
    pricePlusVat: false,
    rooms: 2,
    sqm: 50,
    location: null,
    firstSeen: lastSeen - 10 * DAY,
    lastSeen,
    starred: false,
    gone: false,
    history: [],
  };
}

const SOURCES = [source({}), source({ id: "imobiliare", displayName: "imobiliare.ro", lastRunOk: false })];
const LISTINGS = [
  listing(1, "Seen in the last run", "storia", RUN - 200),
  listing(2, "Gone since three days", "storia", RUN - 3 * DAY),
  listing(3, "Seen in the last good run", "imobiliare", RUN - 2 * DAY),
  listing(4, "Gone before the last good run", "imobiliare", RUN - 5 * DAY),
];

function apiPath(input: string): string {
  const path = input.split("?")[0]!;
  if (!path.startsWith("/ro-housing-api/")) throw new Error(`no /ro-housing-api prefix: ${input}`);
  return path.slice("/ro-housing-api".length);
}

function mockApi(routes: Record<string, () => [number, unknown]>) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      const key = `${init?.method ?? "GET"} ${apiPath(input)}`;
      calls.push(key);
      const handler = routes[key];
      if (!handler) throw new Error(`unexpected ${key}`);
      const [status, payload] = handler();
      return new Response(JSON.stringify(payload), { status });
    }),
  );
  return calls;
}

const row = (name: RegExp) => screen.getByRole("row", { name });

beforeEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("<ListingsPage> staleness", () => {
  it("dims, on a fresh page load, the rows older than their source’s last run", async () => {
    mockApi({
      "GET /api/listings": () => [200, LISTINGS],
      "GET /api/sources": () => [200, SOURCES],
    });
    render(<ListingsPage />);

    expect(await screen.findByText("Seen in the last run")).toBeInTheDocument();
    expect(row(/Seen in the last run/)).not.toHaveAttribute("data-stale");
    expect(row(/Gone since three days/)).toHaveAttribute("data-stale");
    expect(row(/Seen in the last good run/)).not.toHaveAttribute("data-stale");
    expect(row(/Gone before the last good run/)).toHaveAttribute("data-stale");
  });

  it("puts the last-seen date in the Age cell’s title", async () => {
    mockApi({
      "GET /api/listings": () => [200, LISTINGS],
      "GET /api/sources": () => [200, SOURCES],
    });
    render(<ListingsPage />);

    const age = await screen.findAllByTitle(/^Last seen \d{4}-\d{2}-\d{2} \d{2}:\d{2}/);
    expect(age).toHaveLength(4);
    expect(screen.getAllByTitle(/not found by its source’s last refresh/)).toHaveLength(2);
  });

  it("says so when Refresh fails, and dims nothing new", async () => {
    const calls = mockApi({
      "GET /api/listings": () => [200, LISTINGS],
      "GET /api/sources": () => [200, SOURCES],
      "POST /api/refresh": () => [500, { error: "database is locked" }],
    });
    const user = userEvent.setup();
    render(<ListingsPage />);
    await screen.findByText("Seen in the last run");

    await user.click(screen.getByRole("button", { name: "Refresh" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Refresh failed. Database is locked");
    expect(screen.getByRole("button", { name: "Refresh" })).toBeEnabled();
    expect(row(/Seen in the last run/)).not.toHaveAttribute("data-stale");
    expect(row(/Seen in the last good run/)).not.toHaveAttribute("data-stale");
    expect(calls.filter((c) => c === "GET /api/listings")).toHaveLength(1);
  });

  it("says when another Refresh is already running (409)", async () => {
    mockApi({
      "GET /api/listings": () => [200, LISTINGS],
      "GET /api/sources": () => [200, SOURCES],
      "POST /api/refresh": () => [409, { error: "a refresh is already running" }],
    });
    const user = userEvent.setup();
    render(<ListingsPage />);
    await screen.findByText("Seen in the last run");

    await user.click(screen.getByRole("button", { name: "Refresh" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Another Refresh is already running. Try again when it has finished.",
    );
  });
});

describe("<ListingsPage> a Refresh that finds nothing", () => {
  it("warns about the source, and its listings are not dimmed by that run", async () => {
    let refreshed = false;
    const after = [
      source({ lastRunAt: RUN + DAY, lastRunCount: 0 }),
      source({ id: "imobiliare", displayName: "imobiliare.ro", lastRunOk: false }),
    ];
    mockApi({
      "GET /api/listings": () => [200, LISTINGS],
      "GET /api/sources": () => [200, refreshed ? after : SOURCES],
      "POST /api/refresh": () => {
        refreshed = true;
        return [
          200,
          {
            perSource: [
              { id: "storia", ok: true, count: 0, warning: "no listings found" },
              { id: "imobiliare", ok: false, count: 0, errorMsg: "HTTP 403" },
            ],
          },
        ];
      },
    });
    const user = userEvent.setup();
    render(<ListingsPage />);
    await screen.findByText("Seen in the last run");

    await user.click(screen.getByRole("button", { name: "Refresh" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "storia.ro found no listings. The search URL or the site's page may have changed",
    );
    expect(screen.getByText("empty")).toBeInTheDocument();
    expect(screen.getByText("failed")).toBeInTheDocument();
    await vi.waitFor(() => expect(row(/Seen in the last run/)).not.toHaveAttribute("data-stale"));
    expect(row(/Gone since three days/)).toHaveAttribute("data-stale");
  });

  it("no warning when every source found listings", async () => {
    mockApi({
      "GET /api/listings": () => [200, LISTINGS],
      "GET /api/sources": () => [200, SOURCES],
      "POST /api/refresh": () => [200, { perSource: [{ id: "storia", ok: true, count: 4 }] }],
    });
    const user = userEvent.setup();
    render(<ListingsPage />);
    await screen.findByText("Seen in the last run");

    await user.click(screen.getByRole("button", { name: "Refresh" }));

    expect(await screen.findByText("ok")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

describe("<ListingsPage> prices before VAT", () => {
  it("shows +TVA beside the price and the €/m² of a listing priced before VAT", async () => {
    const net = { ...listing(5, "New build, priced + TVA", "storia", RUN - 200), pricePlusVat: true };
    mockApi({
      "GET /api/listings": () => [200, [net, LISTINGS[0]]],
      "GET /api/sources": () => [200, SOURCES],
    });
    render(<ListingsPage />);

    const marked = await screen.findByRole("row", { name: /New build, priced \+ TVA/ });
    expect(within(marked).getAllByText("+TVA")).toHaveLength(2);
    expect(within(marked).getByText("90.000 €")).toBeInTheDocument();
    expect(within(row(/Seen in the last run/)).queryByText("+TVA")).not.toBeInTheDocument();
  });
});

describe("<ListingsPage> when the API is down", () => {
  it('shows the alert, not "No listings yet", and Retry loads the table', async () => {
    let up = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string) => {
        if (!up) return new Response("", { status: 502, headers: { "Content-Type": "text/plain" } });
        const body = apiPath(input) === "/api/sources" ? SOURCES : LISTINGS;
        return new Response(JSON.stringify(body), { status: 200 });
      }),
    );
    const user = userEvent.setup();
    render(<ListingsPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't load the listings. Can't reach the API: is it running?",
    );
    expect(screen.queryByText(/No listings yet/)).not.toBeInTheDocument();
    expect(screen.queryByText("0 listings")).not.toBeInTheDocument();

    up = true;
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Seen in the last run")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("<ListingsPage> the search", () => {
  function mockSearchApi(listings: () => Listing[] = () => LISTINGS) {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string) => {
        if (apiPath(input) === "/api/listings") urls.push(input);
        const body = apiPath(input) === "/api/sources" ? SOURCES : listings();
        return new Response(JSON.stringify(body), { status: 200 });
      }),
    );
    return urls;
  }
  const lastUrl = (urls: string[]) => new URL(urls.at(-1) ?? "", "http://x").searchParams;

  it("applies typed words 300 ms after typing stops, and writes them to the address and storage", async () => {
    const urls = mockSearchApi();
    const user = userEvent.setup();
    render(<ListingsPage />);
    await screen.findByText("Seen in the last run");
    expect(urls).toHaveLength(1);

    await user.type(screen.getByRole("searchbox", { name: "Search" }), "2 camere Girocului");
    expect(urls).toHaveLength(1);
    await vi.waitFor(() => expect(urls).toHaveLength(2));
    expect(lastUrl(urls).get("q")).toBe("2 camere Girocului");
    expect(window.location.search).toBe("?q=2+camere+Girocului");
    expect(window.localStorage.getItem("ro-housing.search")).toContain("Girocului");
  });

  it("applies at once on Enter", async () => {
    const urls = mockSearchApi();
    const user = userEvent.setup();
    render(<ListingsPage />);
    await screen.findByText("Seen in the last run");

    await user.type(screen.getByRole("searchbox", { name: "Search" }), "fabric{Enter}");
    await vi.waitFor(() => expect(lastUrl(urls).get("q")).toBe("fabric"), { timeout: 150 });
  });

  it("sends the max price, the rooms and the sort", async () => {
    const urls = mockSearchApi();
    const user = userEvent.setup();
    render(<ListingsPage />);
    await screen.findByText("Seen in the last run");

    await user.click(screen.getByRole("button", { name: "2" }));
    await user.click(screen.getByRole("button", { name: "4+" }));
    await user.type(screen.getByRole("spinbutton", { name: "Max price (€)" }), "95000{Enter}");
    await vi.waitFor(() => expect(lastUrl(urls).get("maxPrice")).toBe("95000"));
    expect(lastUrl(urls).get("rooms")).toBe("2,4");
    expect(window.location.search).toBe("?maxPrice=95000&rooms=2%2C4");
  });

  it("never sends a max price of zero or less", async () => {
    const urls = mockSearchApi();
    const user = userEvent.setup();
    render(<ListingsPage />);
    await screen.findByText("Seen in the last run");

    await user.type(screen.getByRole("spinbutton", { name: "Max price (€)" }), "-5{Enter}");
    await new Promise((r) => setTimeout(r, 400));
    expect(urls).toHaveLength(1);
  });

  it("starts from the address, over what storage holds", async () => {
    window.localStorage.setItem("ro-housing.search", JSON.stringify({ q: "old" }));
    window.history.replaceState(null, "", "/?q=fabric&rooms=3&sort=priceAsc");
    const urls = mockSearchApi();
    render(<ListingsPage />);
    await screen.findByText("Seen in the last run");

    expect(lastUrl(urls).get("q")).toBe("fabric");
    expect(lastUrl(urls).get("rooms")).toBe("3");
    expect(lastUrl(urls).get("sort")).toBe("priceAsc");
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue("fabric");
    expect(screen.getByRole("button", { name: "3" })).toHaveAttribute("aria-pressed", "true");
  });

  it("starts from storage when the address has no search", async () => {
    window.localStorage.setItem("ro-housing.search", JSON.stringify({ q: "girocului", maxPrice: "80000" }));
    const urls = mockSearchApi();
    render(<ListingsPage />);
    await screen.findByText("Seen in the last run");

    expect(lastUrl(urls).get("q")).toBe("girocului");
    expect(lastUrl(urls).get("maxPrice")).toBe("80000");
  });

  it("works when storage throws", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    mockSearchApi();
    render(<ListingsPage />);
    expect(await screen.findByText("Seen in the last run")).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it("says nothing matches and clears every field", async () => {
    window.history.replaceState(null, "", "/?q=zzz&maxPrice=1000&rooms=2");
    const urls = mockSearchApi(() => (new URL(urls.at(-1) ?? "", "http://x").searchParams.has("q") ? [] : LISTINGS));
    const user = userEvent.setup();
    render(<ListingsPage />);

    expect(await screen.findByText("No listings match.")).toBeInTheDocument();
    expect(screen.getByText("0 listings")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear search" }));

    expect(await screen.findByText("Seen in the last run")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue("");
    expect(screen.getByRole("spinbutton", { name: "Max price (€)" })).toHaveValue(null);
    expect(screen.getByRole("button", { name: "2" })).toHaveAttribute("aria-pressed", "false");
    expect(window.location.search).toBe("");
  });
});

describe("<ListingsPage> stars", () => {
  it("stars and unstars a row, and says so when the server refuses", async () => {
    const calls = mockApi({
      "GET /api/listings": () => [200, LISTINGS],
      "GET /api/sources": () => [200, SOURCES],
      "PUT /api/listings/1/star": () => [204, null],
      "DELETE /api/listings/1/star": () => [204, null],
      "PUT /api/listings/2/star": () => [404, { error: "not found" }],
    });
    const user = userEvent.setup();
    render(<ListingsPage />);
    const star = await screen.findByRole("button", { name: "Star Seen in the last run" });
    expect(star).toHaveAttribute("aria-pressed", "false");

    await user.click(star);
    expect(screen.getByRole("button", { name: "Star Seen in the last run" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Star Seen in the last run" }));
    expect(screen.getByRole("button", { name: "Star Seen in the last run" })).toHaveAttribute("aria-pressed", "false");
    expect(calls).toContain("PUT /api/listings/1/star");
    expect(calls).toContain("DELETE /api/listings/1/star");

    await user.click(screen.getByRole("button", { name: "Star Gone since three days" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't star that listing.");
    expect(screen.getByRole("button", { name: "Star Gone since three days" })).toHaveAttribute("aria-pressed", "false");
  });

  it("asks only for starred listings when Starred is on, and marks a gone one in place of its age", async () => {
    const asked: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string) => {
        const path = apiPath(input);
        if (path === "/api/sources") return new Response(JSON.stringify(SOURCES));
        asked.push(input);
        const rows = input.includes("starred=1")
          ? [{ ...listing(5, "Kept but gone", "storia", RUN - 9 * DAY), starred: true, gone: true }]
          : LISTINGS;
        return new Response(JSON.stringify(rows));
      }),
    );
    const user = userEvent.setup();
    render(<ListingsPage />);
    await screen.findByText("Seen in the last run");
    expect(screen.queryByText("gone")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Starred" }));

    expect(await screen.findByText("Kept but gone")).toBeInTheDocument();
    expect(within(row(/Kept but gone/)).getByText("gone")).toBeInTheDocument();
    expect(screen.queryByText("Seen in the last run")).not.toBeInTheDocument();
    expect(asked.at(-1)).toContain("starred=1");
    expect(window.location.search).toBe("?starred=1");
  });
});
