import type { Listing, Source } from "../api.ts";
import { cn } from "../lib/cn.ts";
import { fmtAge, fmtPrice, fmtPricePerSqm, fmtSqm, isNew } from "../lib/format.ts";
import { useLayout, type Layout } from "../lib/useLayout.ts";
import { Icon } from "./Icon.tsx";
import { PriceHistory } from "./PriceHistory.tsx";
import { VatMarker } from "./VatMarker.tsx";
import { Badge } from "./ui/Badge.tsx";
import { Button } from "./ui/Button.tsx";

interface Props {
  listings: Listing[];
  sources: Source[];
  onStar: (listing: Listing, starred: boolean) => void;
  searching?: boolean;
  starredOnly?: boolean;
  onClear?: () => void;
}

const STALE_MARGIN_MS = 5_000;

export function staleCutoffs(sources: Source[], listings: Listing[]): Map<string, number> {
  const cutoffs = new Map<string, number>();
  for (const l of listings) {
    cutoffs.set(l.sourceId, Math.max(cutoffs.get(l.sourceId) ?? 0, l.lastSeen));
  }
  for (const s of sources) {
    if (s.lastRunOk && s.lastRunAt !== null && s.lastRunCount !== 0) {
      cutoffs.set(s.id, s.lastRunAt);
    }
  }
  return cutoffs;
}

function fmtDateTime(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const HEAD = "h-9 whitespace-nowrap border-b border-rule bg-panel-alt px-2 text-left text-xs font-medium text-ink-dim";
const CELL = "h-[52px] px-2 py-[7px] align-middle";
const NUM = `${CELL} whitespace-nowrap text-right`;

function NewMark() {
  return (
    <span className="mr-2 inline-flex items-center gap-[5px] whitespace-nowrap align-[1px] text-xs font-bold text-accent">
      <Icon name="dot" size={8} fill />
      new
    </span>
  );
}

function StaleRing() {
  return <Icon name="ring" size={12} className="mr-1 inline align-[-1px] text-ink-dim" />;
}

/** The source's display name, or its id when the sources list has no row for it. */
function sourceName(sources: Source[], id: string): string {
  return sources.find((s) => s.id === id)?.displayName ?? id;
}

/** A long display name wraps inside its cell instead of running into the next one. */
function SourceBadge({ id, sources }: { id: string; sources: Source[] }) {
  return (
    <Badge title={id} className="max-w-full whitespace-normal [overflow-wrap:anywhere]">
      {sourceName(sources, id)}
    </Badge>
  );
}

function title(l: Listing): string {
  return l.title ?? l.sourceUid;
}

interface RowProps {
  listing: Listing;
  sources: Source[];
  stale: boolean;
  onStar: (listing: Listing, starred: boolean) => void;
}

function ageTitle(l: Listing, stale: boolean): string {
  return `Last seen ${fmtDateTime(l.lastSeen)}${stale ? ", not found by its source’s last refresh" : ""}`;
}

function StarButton({ listing, onStar, className }: Pick<RowProps, "listing" | "onStar"> & { className?: string }) {
  return (
    <Button
      variant="ghost"
      className={cn("w-10 px-0", className)}
      aria-label={`Star ${title(listing)}`}
      aria-pressed={listing.starred}
      onClick={() => onStar(listing, !listing.starred)}
    >
      <Icon name="star" size={listing.starred ? 18 : 16} fill={listing.starred} className="shrink-0" />
    </Button>
  );
}

function GoneMark({ listing }: { listing: Listing }) {
  return (
    <span
      className="font-bold text-warn"
      title={`Last seen ${fmtDateTime(listing.lastSeen)}; its source no longer lists it`}
    >
      gone
    </span>
  );
}

function TitleLink({ listing, className }: { listing: Listing; className?: string }) {
  return (
    <a
      href={listing.url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "break-words underline decoration-rule-soft underline-offset-[3px] hover:decoration-ink hover:decoration-2",
        className,
      )}
    >
      {title(listing)}
    </a>
  );
}

function TableRow({ listing: l, sources, stale, onStar, layout }: RowProps & { layout: Layout }) {
  const full = layout === "full";
  return (
    <tr
      data-stale={stale || undefined}
      className={cn("group border-b border-rule-soft last:border-b-0", stale && "text-ink-dim")}
    >
      <td className={cn(CELL, "pl-4 group-hover:bg-panel-alt")}>
        {isNew(l.firstSeen) && <NewMark />}
        <TitleLink listing={l} />
        {!full && l.location && <div className="mt-0.5 text-xs text-ink-dim">{l.location}</div>}
      </td>
      <td className={cn(CELL, "group-hover:bg-panel-alt")}>
        <SourceBadge id={l.sourceId} sources={sources} />
      </td>
      <td className={cn(NUM, "group-hover:bg-panel-alt")}>{l.rooms ?? "—"}</td>
      <td className={cn(NUM, "group-hover:bg-panel-alt")}>{fmtSqm(l.sqm)}</td>
      <td className={cn(NUM, "text-lg font-bold group-hover:bg-panel-alt")}>
        {fmtPrice(l.priceEur)}
        <VatMarker stacked show={l.pricePlusVat && l.priceEur !== null} />
      </td>
      <td className={cn(NUM, "group-hover:bg-panel-alt")}>
        {fmtPricePerSqm(l.priceEur, l.sqm)}
        <VatMarker stacked show={l.pricePlusVat && l.priceEur !== null && l.sqm !== null} />
      </td>
      {full && <td className={cn(CELL, "group-hover:bg-panel-alt")}>{l.location ?? "—"}</td>}
      <td
        className={cn(CELL, "whitespace-nowrap group-hover:bg-panel-alt")}
        title={l.gone ? undefined : ageTitle(l, stale)}
      >
        {l.gone ? (
          <GoneMark listing={l} />
        ) : (
          <>
            {stale && <StaleRing />}
            {fmtAge(l.firstSeen)}
          </>
        )}
      </td>
      <td className={cn(CELL, "group-hover:bg-panel-alt")}>
        <PriceHistory history={l.history} width={full ? 80 : 72} />
      </td>
      <td className={cn(CELL, "pl-2 pr-4 text-right text-ink group-hover:bg-panel-alt")}>
        <StarButton listing={l} onStar={onStar} />
      </td>
    </tr>
  );
}

function CardItem({ listing: l, sources, stale, onStar }: RowProps) {
  const dim = stale ? "text-ink-dim" : "";
  return (
    <li
      className={cn("border-b border-rule-soft px-3 pb-2 pt-3 last:border-b-0", stale && "text-ink-dim")}
      data-stale={stale || undefined}
    >
      <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="whitespace-nowrap text-xl font-bold">
          {fmtPrice(l.priceEur)}
          <VatMarker show={l.pricePlusVat && l.priceEur !== null} />
        </span>
        <span className={cn("whitespace-nowrap", !stale && "text-ink")}>
          {fmtPricePerSqm(l.priceEur, l.sqm)}
          <VatMarker show={l.pricePlusVat && l.priceEur !== null && l.sqm !== null} />
        </span>
        <span className={cn("ml-auto", dim)}>
          <PriceHistory history={l.history} width={72} />
        </span>
      </div>
      <div className="mt-0.5 text-lg">
        {isNew(l.firstSeen) && <NewMark />}
        <TitleLink listing={l} />
      </div>
      <div className="mt-0.5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2">
        <div className="flex min-w-0 flex-wrap gap-x-3">
          <span>{l.rooms === null ? "—" : `${l.rooms} ${l.rooms === 1 ? "room" : "rooms"}`}</span>
          <span>{fmtSqm(l.sqm)}</span>
          <span className="whitespace-nowrap" title={l.gone ? undefined : ageTitle(l, stale)}>
            {l.gone ? (
              <GoneMark listing={l} />
            ) : (
              <>
                {stale && <StaleRing />}
                {fmtAge(l.firstSeen)}
              </>
            )}
          </span>
        </div>
        <StarButton
          listing={l}
          onStar={onStar}
          className="col-start-2 row-span-2 row-start-1 h-12 w-12 border-rule-soft"
        />
        <div className="flex min-h-7 min-w-0 flex-wrap items-center gap-x-3">
          {l.location && <span>{l.location}</span>}
          <SourceBadge id={l.sourceId} sources={sources} />
        </div>
      </div>
    </li>
  );
}

function Key() {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-rule bg-panel-alt px-4 py-2.5 text-xs font-medium text-ink-dim">
      <span className="inline-flex items-center">
        <Icon name="ring" size={12} className="mr-1 shrink-0" />
        Dimmed: not found by its source’s last refresh.
      </span>
      <span className="inline-flex items-center">
        <Icon name="dot" size={8} fill className="mr-1.5 shrink-0 text-accent" />
        new: first seen 2 days ago or less. A row can be both new and dimmed.
      </span>
    </div>
  );
}

const COLS: Record<"full" | "mid", number[]> = {
  full: [0, 136, 48, 68, 108, 104, 152, 76, 100, 88],
  mid: [0, 120, 48, 68, 108, 104, 84, 88, 60],
};

export function ListingsTable({ listings, sources, onStar, searching = false, starredOnly = false, onClear }: Props) {
  const layout = useLayout();
  if (listings.length === 0 && starredOnly) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-12">
        <p className="m-0 text-base text-ink-dim">Nothing starred yet. Star a listing to keep it here.</p>
        <Button onClick={onClear}>Clear search</Button>
      </div>
    );
  }
  if (listings.length === 0 && searching) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-12">
        <p className="m-0 text-base text-ink-dim">No listings match.</p>
        <Button onClick={onClear}>Clear search</Button>
      </div>
    );
  }
  if (listings.length === 0) {
    return (
      <p className="px-6 py-12 text-center text-base text-ink-dim">
        No listings yet. Configure source URLs and click Refresh.
      </p>
    );
  }
  const cutoffs = staleCutoffs(sources, listings);
  const rows = listings.map((l) => {
    const cutoff = cutoffs.get(l.sourceId);
    return { l, stale: cutoff !== undefined && l.lastSeen < cutoff - STALE_MARGIN_MS };
  });
  if (layout === "cards") {
    return (
      <>
        <ul className="m-0 grid list-none grid-cols-1 p-0 min-[640px]:grid-cols-2 min-[640px]:[&>li:nth-child(odd)]:border-r min-[640px]:[&>li:nth-child(odd)]:border-r-rule-soft">
          {rows.map(({ l, stale }) => (
            <CardItem key={l.id} listing={l} sources={sources} stale={stale} onStar={onStar} />
          ))}
        </ul>
        <Key />
      </>
    );
  }
  return (
    <>
      <table className="w-full table-fixed">
        <colgroup>
          {COLS[layout].map((w, i) => (
            <col key={i} style={w ? { width: w } : undefined} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th className={cn(HEAD, "pl-4")}>Title</th>
            <th className={HEAD}>Source</th>
            <th className={cn(HEAD, "text-right")}>Rooms</th>
            <th className={cn(HEAD, "text-right")}>m²</th>
            <th className={cn(HEAD, "text-right")}>Price</th>
            <th className={cn(HEAD, "text-right")}>€/m²</th>
            {layout === "full" && <th className={HEAD}>Location</th>}
            <th className={HEAD}>Age</th>
            <th className={HEAD}>History</th>
            <th className={cn(HEAD, "pr-4")}>
              <span className="sr-only">Star</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ l, stale }) => (
            <TableRow key={l.id} listing={l} sources={sources} stale={stale} onStar={onStar} layout={layout} />
          ))}
        </tbody>
      </table>
      <Key />
    </>
  );
}
