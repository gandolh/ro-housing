export interface ScrapedListing {
  sourceUid: string;
  url: string;
  title?: string;
  priceEur?: number;
  pricePlusVat?: boolean;
  rooms?: number;
  sqm?: number;
  location?: string;
  raw: Record<string, unknown>;
}

export interface Adapter {
  id: string;
  displayName: string;
  defaultSearchUrl?: string;
  wholeFeed?: boolean;
  pageUrl?(searchUrl: string, page: number): string;
  scrape(searchUrl: string, signal?: AbortSignal): Promise<ScrapedListing[]>;
}
