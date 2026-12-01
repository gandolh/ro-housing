import { useSyncExternalStore } from "react";

export type Layout = "full" | "mid" | "cards";

const QUERIES = ["(min-width: 1200px)", "(min-width: 960px)"] as const;

function subscribe(onChange: () => void): () => void {
  if (typeof window.matchMedia !== "function") return () => undefined;
  const lists = QUERIES.map((q) => window.matchMedia(q));
  for (const l of lists) l.addEventListener("change", onChange);
  return () => {
    for (const l of lists) l.removeEventListener("change", onChange);
  };
}

function snapshot(): Layout {
  if (typeof window.matchMedia !== "function") return "full";
  if (window.matchMedia(QUERIES[0]).matches) return "full";
  return window.matchMedia(QUERIES[1]).matches ? "mid" : "cards";
}

export function useLayout(): Layout {
  return useSyncExternalStore(subscribe, snapshot, () => "full");
}
