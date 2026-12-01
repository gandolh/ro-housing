const RON_PER_EUR = 5;

export function parsePriceEur(input: string | null | undefined): number | undefined {
  if (!input) return undefined;
  const text = input.replace(/\s+/g, " ").trim();
  const isRon = /\bron\b|\blei\b/i.test(text);
  const isEur = /€|\beur\b/i.test(text);
  const digits = text.replace(/[^\d.,]/g, "");
  if (!digits) return undefined;
  const normalized = digits.replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", ".");
  const n = Number(normalized);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  if (isRon && !isEur) return Math.round(n / RON_PER_EUR);
  return Math.round(n);
}

const PRICE_MIN_EUR = 5_000;
const PRICE_MAX_EUR = 5_000_000;

const PRICE_TOKEN = /(\d{1,3}(?:[.,\s]\d{3})+|\d{4,7})(?:,\d{2})?\s*(?:€|euro?\b)(?!\s*\/\s*m)/iy;
const OLD_PRICE_LABEL = /pre[țţt]\s+vechi\s*:?\s*$/i;
const EXTRA_BEFORE = /(?:\+|discount|reducere)\s*:?\s*$/i;
const EXTRA_AFTER = /^\s*(?:discount|reducere)/i;
const PLUS_VAT = /\+\s*tva\b|f[aăǎ]r[aăǎ]\s+tva\b/i;
const PLUS_VAT_AFTER = /^\s*\(?\s*(?:\+\s*tva\b|f[aăǎ]r[aăǎ]\s+tva\b)/i;
const PLUS_VAT_BEFORE = /f[aăǎ]r[aăǎ]\s+tva\s*:?\s*$/i;

export function isPlusVat(text: string | null | undefined): boolean {
  return Boolean(text && PLUS_VAT.test(text));
}

export function extractPriceEur(text: string | null | undefined): number | undefined {
  return extractPrice(text)?.eur;
}

export function extractPrice(text: string | null | undefined): { eur: number; plusVat: boolean } | undefined {
  if (!text) return undefined;

  const readingsByEnd = new Map<number, { start: number; value: number }[]>();
  for (let i = 0; i < text.length; i++) {
    if (!/\d/.test(text[i] ?? "") || (i > 0 && /[\d.,]/.test(text[i - 1] ?? ""))) continue;
    PRICE_TOKEN.lastIndex = i;
    const m = PRICE_TOKEN.exec(text);
    if (!m || !m[1]) continue;
    const end = i + m[0].length;
    const reading = { start: i, value: Number(m[1].replace(/\D/g, "")) };
    const readings = readingsByEnd.get(end);
    if (readings) readings.push(reading);
    else readingsByEnd.set(end, [reading]);
  }

  const prices: { start: number; value: number; old: boolean; plusVat: boolean }[] = [];
  for (const end of [...readingsByEnd.keys()].sort((a, b) => a - b)) {
    const inRange = (readingsByEnd.get(end) ?? []).filter((r) => r.value >= PRICE_MIN_EUR && r.value <= PRICE_MAX_EUR);
    const chosen = inRange[inRange.length - 1];
    if (!chosen) continue;
    const before = text.slice(Math.max(0, chosen.start - 24), chosen.start);
    const after = text.slice(end, end + 16);
    if (EXTRA_BEFORE.test(before) || EXTRA_AFTER.test(after)) continue;
    prices.push({
      ...chosen,
      old: OLD_PRICE_LABEL.test(before),
      plusVat: PLUS_VAT_AFTER.test(after) || PLUS_VAT_BEFORE.test(before),
    });
  }

  const oldValues = new Set(prices.filter((p) => p.old).map((p) => p.value));
  const price = prices.find((p) => !oldValues.has(p.value));
  return price && { eur: price.value, plusVat: price.plusVat };
}

export function cardPrice(text: string | null | undefined): {
  priceEur?: number;
  pricePlusVat?: boolean;
} {
  const price = extractPrice(text);
  return price ? { priceEur: price.eur, pricePlusVat: price.plusVat } : {};
}

export function stripTrailingPrice(input: string | null | undefined): string | undefined {
  if (!input) return undefined;
  const m = input.match(/\s*[\d][\d.,\s]*\s*(?:€|eur\b)/i);
  if (!m || m.index === undefined) return cleanText(input);
  return cleanText(input.slice(0, m.index));
}

export function locationFromImobiliareUrl(url: string): string | undefined {
  try {
    const path = new URL(url).pathname;
    const m = path.match(/timisoara-([a-z0-9-]+?)-(?:mobilat-)?\d+-cam/i);
    if (m && m[1]) return m[1].replace(/-/g, " ");
    const g = path.match(/garsoniera-de-vanzare-timisoara-([a-z0-9-]+?)-\d/i);
    if (g && g[1]) return g[1].replace(/-/g, " ");
    return undefined;
  } catch {
    return undefined;
  }
}

export function parseRooms(input: string | null | undefined): number | undefined {
  if (!input) return undefined;
  const m = input.match(/(?<![\d.,])(\d+)\s*(camere|camera|cam\b|room)/i);
  if (m && m[1]) return Number(m[1]);
  const bare = input.match(/^\s*(\d+)\s*$/);
  if (bare && bare[1]) return Number(bare[1]);
  return undefined;
}

export function parseSqm(input: string | null | undefined): number | undefined {
  if (!input) return undefined;
  const m = input.match(/([\d.,]+)\s*(m\s*²|m\s*2|mp|sqm)/i);
  if (!m || !m[1]) return undefined;
  const n = Number(m[1].replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function cleanText(input: string | null | undefined): string | undefined {
  if (!input) return undefined;
  const t = input.replace(/\s+/g, " ").trim();
  return t.length ? t : undefined;
}

export function slugFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\/$/, "");
    const last = path.split("/").pop();
    return last && last.length > 0 ? last : path || url;
  } catch {
    return url;
  }
}
