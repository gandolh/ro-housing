import { useSyncExternalStore } from "react";
import { appBase } from "./base.ts";

export type Page = "app" | "login" | "account";

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

export function pageOf(pathname: string, base: string = appBase()): Page {
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : "";
  const name = rest.replace(/\/+$/, "");
  return name === "login" ? "login" : name === "account" ? "account" : "app";
}

export function pathOf(page: Page): string {
  return page === "app" ? appBase() : `${appBase()}${page}`;
}

export function navigate(page: Page, { replace = false }: { replace?: boolean } = {}): void {
  const path = pathOf(page);
  if (window.location.pathname === path) return;
  const target = `${path}${window.location.search}`;
  if (replace) window.history.replaceState(null, "", target);
  else window.history.pushState(null, "", target);
  for (const listener of listeners) listener();
}

export function replaceQuery(query: string): void {
  if (window.location.search === query) return;
  window.history.replaceState(null, "", `${window.location.pathname}${query}${window.location.hash}`);
}

export function usePage(): Page {
  return useSyncExternalStore(subscribe, () => pageOf(window.location.pathname));
}
