import { afterEach, describe, expect, it } from "vitest";
import { appBase } from "./base.ts";
import { navigate, replaceQuery } from "./route.ts";

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("navigate", () => {
  it("keeps the query string, so a search survives the account dialog", () => {
    window.history.replaceState(null, "", `${appBase()}?q=fabric&rooms=2`);
    navigate("account");
    expect(window.location.pathname).toBe(`${appBase()}account`);
    expect(window.location.search).toBe("?q=fabric&rooms=2");
    navigate("app", { replace: true });
    expect(window.location.pathname).toBe(appBase());
    expect(window.location.search).toBe("?q=fabric&rooms=2");
  });
});

describe("replaceQuery", () => {
  it("rewrites the query in place, without a history entry", () => {
    window.history.replaceState(null, "", `${appBase()}`);
    const before = window.history.length;
    replaceQuery("?q=girocului");
    expect(window.location.search).toBe("?q=girocului");
    replaceQuery("");
    expect(window.location.search).toBe("");
    expect(window.history.length).toBe(before);
  });
});
