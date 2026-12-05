import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ApiErrorNotice } from "../components/ApiErrorNotice.tsx";
import { ListingsTable } from "../components/ListingsTable.tsx";
import { Icon } from "../components/Icon.tsx";
import { RefreshPrompt } from "../components/RefreshPrompt.tsx";
import { LastRun } from "../components/RunStatus.tsx";
import { Island, IslandHead } from "../components/ui/Panel.tsx";
import { Field, FieldLabel } from "../components/ui/Field.tsx";
import { Input } from "../components/ui/Input.tsx";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../components/ui/Select.tsx";
import { ToggleGroup } from "../components/ui/ToggleGroup.tsx";
import { api, apiErrorMessage, type Listing, type Source } from "../api.ts";
import {
  EMPTY_SEARCH,
  cleanPrice,
  SORTS,
  isEmptySearch,
  listingParams,
  loadSearch,
  rememberSearch,
  searchToQuery,
  type RoomChoice,
  type Search,
  type SearchSort,
} from "../lib/search.ts";
import { replaceQuery } from "../route.ts";

const SORT_LABELS: Record<SearchSort, string> = {
  newest: "Newest first",
  priceAsc: "Price, low first",
  priceDesc: "Price, high first",
  ppsqmAsc: "€/m², low first",
};

const ROOM_OPTIONS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4+" },
] as const;

const STARRED_OPTIONS = [
  {
    value: "starred",
    label: (
      <span className="inline-flex items-center gap-1.5">
        <Icon name="star" />
        Starred
      </span>
    ),
  },
] as const;

const TYPING_PAUSE_MS = 300;

function Labeled({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <div className="mb-1 text-xs font-medium text-ink-dim">{label}</div>
      {children}
    </div>
  );
}

export function ListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [search, setSearch] = useState<Search>(() => loadSearch(window.location.search));
  const [draft, setDraft] = useState({ q: search.q, maxPrice: search.maxPrice });
  const [loadError, setLoadError] = useState<{ error: unknown } | null>(null);
  const [starError, setStarError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);

  const ran = useMemo(() => sources.filter((s) => s.lastRunAt !== null), [sources]);

  const sourceLabels = useMemo(
    () => Object.fromEntries([["", "All sources"], ...ran.map((s) => [s.id, s.displayName])]) as Record<string, string>,
    [ran],
  );

  const reload = useCallback(async () => {
    const mine = ++latest.current;
    setLoading(true);
    try {
      const [ls, ss] = await Promise.all([api.listListings(listingParams(search)), api.listSources()]);
      if (mine !== latest.current) return;
      setListings(ls);
      setSources(ss);
      setLoadError(null);
    } catch (error) {
      if (mine === latest.current) setLoadError({ error });
    } finally {
      if (mine === latest.current) setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    replaceQuery(searchToQuery(search));
    rememberSearch(search);
  }, [search]);

  const applyDraft = useCallback(() => {
    const maxPrice = cleanPrice(draft.maxPrice);
    setSearch((s) => (s.q === draft.q && s.maxPrice === maxPrice ? s : { ...s, q: draft.q, maxPrice }));
  }, [draft]);

  useEffect(() => {
    const timer = setTimeout(applyDraft, TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [applyDraft]);

  const applyOnEnter = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    applyDraft();
  };

  const clear = () => {
    setDraft({ q: "", maxPrice: "" });
    setSearch(EMPTY_SEARCH);
  };

  const star = async (listing: Listing, starred: boolean) => {
    setStarError(null);
    try {
      await api.setStar(listing.id, starred);
      setListings((ls) => ls.map((l) => (l.id === listing.id ? { ...l, starred } : l)));
    } catch (err) {
      setStarError(`Couldn't ${starred ? "star" : "unstar"} that listing. ${apiErrorMessage(err)}`);
    }
  };

  const failed = ran.filter((s) => s.lastRunOk === false).map((s) => s.displayName);

  return (
    <Island aria-label="Listings">
      <IslandHead className="gap-y-3 max-[820px]:p-3">
        <form
          role="search"
          onSubmit={(event: FormEvent) => event.preventDefault()}
          className="flex w-full items-end gap-3 max-[820px]:grid max-[820px]:grid-cols-1 max-[820px]:gap-2"
        >
          <Field className="min-w-0 flex-1">
            <FieldLabel>Search</FieldLabel>
            <Input
              type="search"
              maxLength={200}
              onKeyDown={applyOnEnter}
              autoComplete="off"
              placeholder="2 camere Girocului"
              value={draft.q}
              onChange={(e) => setDraft((d) => ({ ...d, q: e.target.value }))}
              className="max-[820px]:h-12 [&::-webkit-search-cancel-button]:hidden"
            />
          </Field>
          <Field className="w-44 max-[820px]:w-full">
            <FieldLabel>Max price (€)</FieldLabel>
            <Input
              onKeyDown={applyOnEnter}
              type="number"
              inputMode="numeric"
              min={0}
              step={1000}
              value={draft.maxPrice}
              onChange={(e) => setDraft((d) => ({ ...d, maxPrice: e.target.value }))}
              className="max-[820px]:h-12"
            />
          </Field>
        </form>

        <div className="flex w-full flex-wrap items-end gap-3 max-[820px]:grid max-[820px]:grid-cols-2 max-[820px]:gap-2">
          <Labeled label="Rooms" className="max-[820px]:col-span-2">
            <ToggleGroup
              label="Rooms"
              options={ROOM_OPTIONS}
              value={search.rooms}
              className="max-[820px]:flex max-[820px]:w-full"
              onValueChange={(rooms: RoomChoice[]) => setSearch((s) => ({ ...s, rooms }))}
            />
          </Labeled>

          <Labeled label="Shortlist" className="max-[820px]:col-span-2">
            <ToggleGroup
              label="Shortlist"
              options={STARRED_OPTIONS}
              value={search.starred ? ["starred"] : []}
              className="max-[820px]:flex max-[820px]:w-full"
              onValueChange={(on) => setSearch((s) => ({ ...s, starred: on.length > 0 }))}
            />
          </Labeled>

          <Labeled label="Source" className="max-[820px]:col-span-2">
            <Select
              items={sourceLabels}
              value={search.source}
              onValueChange={(v) => setSearch((s) => ({ ...s, source: String(v) }))}
            >
              <SelectTrigger aria-label="Source" className="h-10 w-44 max-[820px]:h-12 max-[820px]:w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectPopup className="min-w-72">
                <SelectItem value="">All sources</SelectItem>
                {ran.map((s) => (
                  <SelectItem key={s.id} value={s.id} detail={<LastRun source={s} />}>
                    {s.displayName}
                  </SelectItem>
                ))}
              </SelectPopup>
            </Select>
          </Labeled>

          <Labeled label="Sort" className="max-[820px]:col-span-2">
            <Select
              items={SORT_LABELS}
              value={search.sort}
              onValueChange={(v) => setSearch((s) => ({ ...s, sort: v as SearchSort }))}
            >
              <SelectTrigger aria-label="Sort by" className="h-10 w-44 max-[820px]:h-12 max-[820px]:w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectPopup>
                {SORTS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {SORT_LABELS[k]}
                  </SelectItem>
                ))}
              </SelectPopup>
            </Select>
          </Labeled>

          <div className="ml-auto flex items-center gap-4 max-[820px]:col-span-2 max-[820px]:ml-0 max-[820px]:grid max-[820px]:grid-cols-2 max-[820px]:gap-2">
            {!loadError && (
              <span className="whitespace-nowrap font-medium text-ink-dim max-[820px]:col-span-2">
                {listings.length} {listings.length === 1 ? "listing" : "listings"}
              </span>
            )}
            <RefreshPrompt search={search} sources={sources} />
          </div>
        </div>

        {failed.length > 0 && (
          <p className="m-0 inline-flex items-center gap-2 text-xs font-bold text-warn">
            <Icon name="warn" />
            {failed.join(", ")} failed on its last run
          </p>
        )}
      </IslandHead>

      {starError && (
        <p role="alert" className="m-3 border border-bad bg-bad-soft px-3 py-2 text-xs text-bad">
          {starError}
        </p>
      )}

      {loadError ? (
        <div className="p-3">
          <ApiErrorNotice
            action="Couldn't load the listings"
            error={loadError.error}
            onRetry={() => void reload()}
            busy={loading}
          />
        </div>
      ) : (
        <ListingsTable
          listings={listings}
          sources={sources}
          onStar={(l, on) => void star(l, on)}
          searching={!isEmptySearch(search)}
          starredOnly={searchToQuery(search) === "?starred=1"}
          onClear={clear}
        />
      )}
    </Island>
  );
}
