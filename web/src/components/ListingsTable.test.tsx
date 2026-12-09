import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Listing, Source } from "../api.ts";
import { ListingsTable } from "./ListingsTable.tsx";

function listing(id: number, sourceId: string): Listing {
  return {
    id,
    sourceId,
    sourceUid: `uid-${id}`,
    url: `https://example.test/${id}`,
    title: `Flat ${id}`,
    priceEur: 125000,
    pricePlusVat: false,
    rooms: 2,
    sqm: 68,
    location: null,
    firstSeen: 1_000,
    lastSeen: 2_000,
    starred: false,
    gone: false,
    history: [],
  };
}

const SOURCES: Source[] = [
  {
    id: "agentie-imo-tm",
    displayName: "agentie-imobiliare-timisoara.ro",
    lastRunAt: null,
    lastRunOk: null,
    lastRunCount: null,
  },
];

describe("the Source badge", () => {
  it("shows the display name and keeps the id in its title", () => {
    render(<ListingsTable listings={[listing(1, "agentie-imo-tm")]} sources={SOURCES} onStar={() => undefined} />);
    const badge = screen.getByText("agentie-imobiliare-timisoara.ro");
    expect(badge).toHaveAttribute("title", "agentie-imo-tm");
    expect(screen.queryByText("agentie-imo-tm")).toBeNull();
  });

  it("falls back to the id when the sources list has no row for it", () => {
    render(<ListingsTable listings={[listing(2, "gone-source")]} sources={SOURCES} onStar={() => undefined} />);
    expect(screen.getByText("gone-source")).toHaveAttribute("title", "gone-source");
  });
});
