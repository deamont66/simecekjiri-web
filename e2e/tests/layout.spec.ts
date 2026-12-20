// Mobile layout (plan 1.5): one-row title bar, no horizontal scroll, and the
// visitor's first screen shows who this is, also with the bottom panel showing.
import { test, expect, setLangCookie, suggestPanel } from "./helpers";

for (const locale of ["cs", "en"] as const) {
  test(`${locale}: title bar is one row and nothing scrolls sideways from 320 to 1280 px`, async ({
    page,
    context,
    baseURL,
  }) => {
    await setLangCookie(context, locale, baseURL!);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(locale === "cs" ? "/" : "/en/");
    await page.evaluate(() => document.fonts.ready);
    for (let width = 320; width <= 1280; width += 10) {
      await page.setViewportSize({ width, height: 800 });
      const m = await page.evaluate(() => {
        const header = document.querySelector("header")!;
        const tops = [...header.querySelectorAll("a")]
          .filter((a) => a.getClientRects().length > 0)
          .map((a) => Math.round(a.getBoundingClientRect().top));
        return {
          headerHeight: header.getBoundingClientRect().height,
          rows: new Set(tops).size,
          overflow: document.documentElement.scrollWidth - innerWidth,
          langLinks: [...header.querySelectorAll("a[data-lang-switch]")].filter((a) => a.getClientRects().length > 0)
            .length,
        };
      });
      expect(m.rows, `links on one row at ${width}px`).toBe(1);
      expect(m.headerHeight, `header height at ${width}px`).toBeLessThanOrEqual(58);
      expect(m.overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
      expect(m.langLinks, `both languages reachable at ${width}px`).toBe(2);
    }
  });
}

for (const { width, height } of [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
]) {
  test.describe(`first screen ${width}x${height}`, () => {
    test.use({ viewport: { width, height }, isMobile: true, hasTouch: true });

    test("cs: name, tagline and the start of the intro are visible", async ({ page }) => {
      await page.goto("/");
      const visible = await firstScreen(page);
      expect(visible.taglineBottom).toBeLessThan(height);
      expect(visible.introTop + 60).toBeLessThan(height);
      expect(visible.h1OneLine).toBe(true);
    });

    test.describe("with the suggestion panel", () => {
      test.use({ locale: "en-US", timezoneId: "Europe/Prague" });

      test("en: hero stays above the panel", async ({ page }) => {
        await page.goto("/en/");
        await expect(suggestPanel(page)).toHaveAttribute("data-state", "in");
        const visible = await firstScreen(page);
        const panelTop = (await suggestPanel(page).boundingBox())!.y;
        expect(visible.taglineBottom).toBeLessThan(panelTop);
        expect(visible.introTop + 24).toBeLessThan(panelTop);
        expect(height - panelTop, "panel height").toBeLessThan(height * 0.2);
      });
    });
  });
}

async function firstScreen(page: import("@playwright/test").Page) {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => {
    const h1 = document.querySelector("h1")!;
    const tagline = h1.nextElementSibling!;
    const intro = h1.parentElement!.nextElementSibling!;
    const lineHeight = parseFloat(getComputedStyle(h1).lineHeight);
    return {
      taglineBottom: tagline.getBoundingClientRect().bottom,
      introTop: intro.getBoundingClientRect().top,
      h1OneLine: h1.getBoundingClientRect().height < lineHeight * 1.5,
    };
  });
}
