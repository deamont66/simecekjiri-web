// Language of "/" (plan 1.2) and the switcher cookie (1.3). Run against the
// production image (Caddy), which applies the same rule as src/worker.ts.
import { test, expect, langCookie, suggestPanel } from "./helpers";
import type { BrowserContext } from "@playwright/test";

test.describe("rule for /", () => {
  const cases: { name: string; headers: Record<string, string>; status: number }[] = [
    { name: "Czech browser", headers: { "Accept-Language": "cs-CZ,cs;q=0.9" }, status: 200 },
    { name: "Slovak browser", headers: { "Accept-Language": "sk" }, status: 200 },
    { name: "English browser", headers: { "Accept-Language": "en-US,en;q=0.9" }, status: 302 },
    { name: "no Accept-Language (crawler)", headers: {}, status: 200 },
    { name: "cookie cs + English browser", headers: { "Accept-Language": "en-US,en;q=0.9", Cookie: "lang=cs" }, status: 200 },
    { name: "cookie en + Czech browser", headers: { "Accept-Language": "cs", Cookie: "lang=en" }, status: 302 },
  ];
  for (const c of cases) {
    test(`${c.name} -> ${c.status}`, async ({ playwright, baseURL }) => {
      // a bare client: no default Accept-Language from a browser context
      const api = await playwright.request.newContext({ baseURL });
      const res = await api.get("/?ref=test", { headers: c.headers, maxRedirects: 0 });
      expect(res.status()).toBe(c.status);
      expect(res.headers()["vary"]).toContain("Accept-Language");
      if (c.status === 302) {
        expect(res.headers()["location"]).toBe("/en/?ref=test");
        expect(res.headers()["cache-control"]).toBe("private, no-store");
      } else {
        expect(await res.text()).toContain('<html lang="cs"');
      }
      await api.dispose();
    });
  }

  test("?lang=cs beats an English browser and an en cookie: the Czech page itself + cookie", async ({ playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL });
    for (const headers of [{ "Accept-Language": "en-US,en;q=0.9" }, { "Accept-Language": "en", Cookie: "lang=en" }]) {
      const res = await api.get("/?lang=cs&ref=x", { headers, maxRedirects: 0 });
      expect(res.status()).toBe(200);
      expect(await res.text()).toContain('<html lang="cs"');
      expect(res.headers()["set-cookie"]).toBe("lang=cs; Path=/; Max-Age=31536000; SameSite=Lax");
      expect(res.headers()["cache-control"]).toBe("private, no-store");
      expect(res.headers()["vary"]).toContain("Accept-Language");
    }
    await api.dispose();
  });

  test("?lang=en beats a Czech browser: 302 to /en/ without the parameter + cookie", async ({ playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL });
    const res = await api.get("/?ref=x&lang=en", { headers: { "Accept-Language": "cs", Cookie: "lang=cs" }, maxRedirects: 0 });
    expect(res.status()).toBe(302);
    expect(res.headers()["location"]).toBe("/en/?ref=x");
    expect(res.headers()["set-cookie"]).toBe("lang=en; Path=/; Max-Age=31536000; SameSite=Lax");
    expect(res.headers()["cache-control"]).toBe("private, no-store");
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
    await api.dispose();
  });

  test("an invalid or repeated ?lang= is ignored", async ({ playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL });
    for (const query of ["lang=de", "lang=CS", "lang=cs&lang=cs"]) {
      const res = await api.get(`/?${query}`, { headers: { "Accept-Language": "en" }, maxRedirects: 0 });
      expect(res.status(), query).toBe(302);
      expect(res.headers()["location"]).toBe(`/en/?${query}`);
      expect(res.headers()["set-cookie"], query).toBeUndefined();
    }
    await api.dispose();
  });

  test("/en/ is never redirected; /cs/ moved to /", async ({ playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL });
    expect((await api.get("/en/", { headers: { "Accept-Language": "cs", Cookie: "lang=cs" }, maxRedirects: 0 })).status()).toBe(200);
    for (const old of ["/cs", "/cs/"]) {
      const res = await api.get(`${old}?a=1`, { maxRedirects: 0 });
      expect(res.status()).toBe(301);
      expect(res.headers()["location"]).toMatch(/^(https?:\/\/[^/]+)?\/\?a=1$/);
    }
    await api.dispose();
  });
});

test.describe("switcher round trip, English browser outside Czechia", () => {
  test.use({ locale: "en-US", timezoneId: "America/New_York" });

  test("CZ sticks thanks to the cookie, EN brings English back", async ({ page, context }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en\/$/);
    expect(await langCookie(context)).toBeUndefined();

    await page.locator("header a[data-lang-switch=cs]").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "cs");
    expect(await langCookie(context)).toBe("cs");

    // returning to "/" later keeps Czech (without the cookie rule 4 would send it to /en/)
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "cs");

    await page.locator("header a[data-lang-switch=en]").click();
    await expect(page).toHaveURL(/\/en\/$/);
    expect(await langCookie(context)).toBe("en");
    await page.goto("/");
    await expect(page).toHaveURL(/\/en\/$/);
  });

  test("the cookie is a plain first-party preference", async ({ page, context }) => {
    await page.goto("/en/");
    await page.locator("header a[data-lang-switch=cs]").click();
    const cookie = (await context.cookies()).find((c) => c.name === "lang")!;
    expect(cookie.path).toBe("/");
    expect(cookie.sameSite).toBe("Lax");
    expect(cookie.expires - Date.now() / 1000).toBeGreaterThan(360 * 24 * 3600);
  });
});

/** Cookies switched off for the site: no Set-Cookie arrives, document.cookie stores nothing. */
async function blockCookies(context: BrowserContext, baseURL: string) {
  // fetched outside the browser context: route.fetch() would store the cookie in the context
  await context.route(`${baseURL}/**`, async (route) => {
    const request = route.request();
    const response = await fetch(request.url(), {
      method: request.method(),
      headers: await request.allHeaders(),
      body: request.postDataBuffer() ?? undefined,
      redirect: "manual",
    });
    const headers: Record<string, string> = {};
    response.headers.forEach((value, name) => {
      // fetch() has already decompressed the body
      if (!["set-cookie", "content-encoding", "content-length"].includes(name)) headers[name] = value;
    });
    await route.fulfill({ status: response.status, headers, body: Buffer.from(await response.arrayBuffer()) });
  });
  await context.addInitScript(() => {
    Object.defineProperty(Document.prototype, "cookie", { get: () => "", set: () => {} });
  });
}

test.describe("switching to Czech without JavaScript, English browser", () => {
  test.use({ locale: "en-US", timezoneId: "America/New_York", javaScriptEnabled: false });

  test("CZ in the header lands on the Czech page; the server stores the choice", async ({ page, context }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en\/$/);
    await expect(page.locator("header a[data-lang-switch=cs]")).toHaveAttribute("href", "/?lang=cs");
    await page.locator("header a[data-lang-switch=cs]").click();
    await expect(page).toHaveURL(/\/\?lang=cs$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "cs");
    expect(await langCookie(context)).toBe("cs");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/$/);
    // later visits to "/" stay Czech
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "cs");
    // and the 404 page's CZ link works the same way
    await page.goto("/does-not-exist");
    await expect(page.locator("a[data-lang-switch=cs]")).toHaveAttribute("href", "/?lang=cs");
  });
});

test.describe("switching to Czech with cookies blocked", () => {
  test.describe("English browser", () => {
    test.use({ locale: "en-US", timezoneId: "America/New_York" });

    test("CZ lands on the Czech page (no loop back to /en/) and the address bar is tidied to /", async ({ page, context, baseURL }) => {
      await blockCookies(context, baseURL!);
      await page.goto("/");
      await expect(page).toHaveURL(/\/en\/$/);
      await page.locator("header a[data-lang-switch=cs]").click();
      await expect(page.locator("html")).toHaveAttribute("lang", "cs");
      await expect(page).toHaveURL(/\/$/);
      expect(await langCookie(context)).toBeUndefined();
    });
  });

  test.describe("English browser in Czechia (suggestion panel)", () => {
    test.use({ locale: "en-US", timezoneId: "Europe/Prague" });

    test("the panel's link keeps the reading position", async ({ page, context, baseURL }) => {
      await blockCookies(context, baseURL!);
      await page.goto("/en/");
      const link = suggestPanel(page).getByRole("link");
      await expect(link).toHaveAttribute("href", "/?lang=cs");
      await page.evaluate(() => document.getElementById("experience")!.scrollIntoView({ behavior: "instant" }));
      await link.click();
      await expect(page.locator("html")).toHaveAttribute("lang", "cs");
      await expect(page).toHaveURL(/\/#experience$/);
      await expect(page.locator("#experience")).toBeInViewport();
    });
  });
});
