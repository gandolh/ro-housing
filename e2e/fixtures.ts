import { test as base, expect, type Page } from "@playwright/test";

const HOUR = 3_600_000;

export const credentials = (): { username: string; password: string } => {
  const username = process.env.E2E_USERNAME;
  const password = process.env.E2E_PASSWORD;
  if (!username || !password) throw new Error("Set E2E_USERNAME and E2E_PASSWORD to the throwaway account.");
  return { username, password };
};

interface Fixtures {
  app: Page;
}

export const test = base.extend<Fixtures>({
  app: async ({ page, baseURL }, use) => {
    const origin = new URL(baseURL ?? "").origin;
    const login = await page.request.post(`${origin}/ro-housing-api/auth/login`, {
      headers: { Origin: origin },
      data: credentials(),
    });
    expect(login.ok()).toBe(true);
    const rows = (await (await page.request.get(`${origin}/ro-housing-api/api/listings`)).json()) as {
      lastSeen: number;
    }[];
    const newest = Math.max(...rows.map((l) => l.lastSeen));
    await page.clock.setFixedTime(newest + 60_000 - 12 * HOUR);
    await page.goto("");
    await listings(page).waitFor();
    await use(page);
  },
});

export { expect };

/** The one screen since brief 45: the Listings island. */
export function listings(page: Page) {
  return page.locator("section[aria-label='Listings']");
}

export async function setTheme(page: Page, theme: "light" | "dark"): Promise<void> {
  await page.evaluate((t) => {
    localStorage.setItem("ro-housing.theme", t);
    document.documentElement.dataset.theme = t;
  }, theme);
}
