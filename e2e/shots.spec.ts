import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, listings, setTheme, test } from "./fixtures.ts";

const DIR = process.env.SHOTS_DIR;
const SIZES = [
  { w: 1280, h: 800 },
  { w: 390, h: 844 },
] as const;

async function firstScreenRows(page: Page, height: number): Promise<number> {
  return page.evaluate((h) => {
    const island = document.querySelector("section[aria-label='Listings']");
    const rows = [...(island?.querySelectorAll("tbody tr, ul > li") ?? [])] as HTMLElement[];
    return rows.filter((r) => {
      const b = r.getBoundingClientRect();
      return b.top >= 0 && b.bottom <= h && b.height > 0;
    }).length;
  }, height);
}

async function tightestCellGap(page: Page): Promise<{ gap: number; row: string } | null> {
  return page.evaluate(() => {
    let worst: { gap: number; row: string } | null = null;
    const rows = document.querySelectorAll("section[aria-label='Listings'] tbody tr");
    for (const tr of rows) {
      const boxes: DOMRect[] = [];
      for (const td of tr.querySelectorAll("td")) {
        const r = document.createRange();
        r.selectNodeContents(td);
        const rects = [...r.getClientRects()].filter((x) => x.width > 0);
        if (rects.length === 0) continue;
        const left = Math.min(...rects.map((x) => x.left));
        const right = Math.max(...rects.map((x) => x.right));
        const top = Math.min(...rects.map((x) => x.top));
        const bottom = Math.max(...rects.map((x) => x.bottom));
        boxes.push(new DOMRect(left, top, right - left, bottom - top));
      }
      for (let i = 1; i < boxes.length; i++) {
        const a = boxes[i - 1] as DOMRect;
        const b = boxes[i] as DOMRect;
        if (b.top >= a.bottom || a.top >= b.bottom) continue;
        const gap = b.left - a.right;
        if (worst === null || gap < worst.gap) worst = { gap, row: tr.textContent?.slice(0, 40) ?? "" };
      }
    }
    return worst;
  });
}

for (const size of [...SIZES, { w: 360, h: 800 }, { w: 1024, h: 800 }, { w: 768, h: 900 }] as const) {
  test(`counts and gaps at ${size.w}x${size.h}`, async ({ app: page }) => {
    await page.setViewportSize({ width: size.w, height: size.h });
    await page.waitForTimeout(400);
    const rows = await firstScreenRows(page, size.h);
    const gap = await tightestCellGap(page);
    console.log(
      `COUNT Listings ${size.w}x${size.h}: ${rows} whole rows; tightest cell gap ${gap?.gap.toFixed(1) ?? "n/a"} (${gap?.row ?? ""})`,
    );
    if (gap) expect(gap.gap, `Listings ${size.w}: ${gap.row}`).toBeGreaterThanOrEqual(8);
  });
}

test.describe("screenshots", () => {
  test.skip(!DIR, "set SHOTS_DIR");
  for (const theme of ["light", "dark"] as const) {
    for (const size of SIZES) {
      test(`drawn screens, ${theme} ${size.w}`, async ({ app: page }) => {
        mkdirSync(DIR ?? ".", { recursive: true });
        await page.setViewportSize({ width: size.w, height: size.h });
        await setTheme(page, theme);
        await page.waitForTimeout(150);
        await page.screenshot({ path: join(DIR ?? ".", `listings-${theme}-${size.w}.png`), fullPage: true });
      });
    }
  }
});

test.describe("undrawn screens", () => {
  test.skip(!DIR, "set SHOTS_DIR");
  for (const size of SIZES) {
    const shoot = async (page: Page, name: string) => {
      await page.waitForTimeout(200);
      await page.screenshot({ path: join(DIR ?? ".", `${name}-light-${size.w}.png`), fullPage: true });
    };

    test(`sign-in ${size.w}`, async ({ page }) => {
      mkdirSync(DIR ?? ".", { recursive: true });
      await page.setViewportSize({ width: size.w, height: size.h });
      await page.goto("");
      await page.getByLabel("Username").waitFor();
      await shoot(page, "signin");
    });

    test(`dialogs ${size.w}`, async ({ app: page }) => {
      await page.setViewportSize({ width: size.w, height: size.h });
      await setTheme(page, "light");

      await page.getByRole("button", { name: process.env.E2E_USERNAME ?? "" }).click();
      await shoot(page, "account");
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Refresh prompt" }).click();
      await shoot(page, "refresh-prompt");
      await page.keyboard.press("Escape");
    });

    test(`empty and error states ${size.w}`, async ({ app: page }) => {
      await page.setViewportSize({ width: size.w, height: size.h });
      await page.route("**/api/listings**", (route) => route.fulfill({ json: [] }));
      await page.reload();
      await listings(page).waitFor();
      await shoot(page, "listings-empty");

      await page.route("**/api/listings**", (route) => route.abort());
      await page.route("**/api/sources", (route) => route.abort());
      await page.reload();
      await listings(page).waitFor();
      await shoot(page, "listings-error");
    });
  }
});
