// "This page is also in Czech" panel (plan 1.4).
import { test, expect, browserLanguages, langCookie, suggestPanel } from "./helpers";

test.describe("English browser in Czechia", () => {
  test.use({ locale: "en-US", timezoneId: "Europe/Prague" });

  test("shows the panel in Czech without taking focus", async ({ page }) => {
    await page.goto("/en/");
    const panel = suggestPanel(page);
    await expect(panel).toHaveAttribute("data-state", "in");
    await expect(panel).toHaveAttribute("lang", "cs");
    await expect(panel.getByRole("status")).toHaveText("# Tato stránka je i v češtině.");
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    const box = (await panel.boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(400);
  });

  test("stay: closes, stores English, does not come back", async ({ page, context }) => {
    await page.goto("/en/");
    await suggestPanel(page).getByRole("button").click();
    await expect(suggestPanel(page)).toHaveCount(0);
    expect(await langCookie(context)).toBe("en");
    await page.reload();
    await page.waitForTimeout(500);
    await expect(suggestPanel(page)).toHaveCount(0);
  });

  test("Escape = stay", async ({ page, context }) => {
    await page.goto("/en/");
    await expect(suggestPanel(page)).toHaveAttribute("data-state", "in");
    await page.keyboard.press("Escape");
    await expect(suggestPanel(page)).toHaveCount(0);
    expect(await langCookie(context)).toBe("en");
  });

  test("switch: opens the Czech page and stores Czech", async ({ page, context }) => {
    await page.goto("/en/");
    await suggestPanel(page).getByRole("link").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "cs");
    expect(await langCookie(context)).toBe("cs");
    await expect(suggestPanel(page)).toHaveCount(0);
  });

  test("switch keeps the reading position", async ({ page }) => {
    await page.goto("/en/");
    await expect(suggestPanel(page)).toHaveAttribute("data-state", "in");
    await page.evaluate(() => document.getElementById("experience")!.scrollIntoView({ block: "start", behavior: "instant" }));
    await suggestPanel(page).getByRole("link").click();
    await expect(page).toHaveURL(/\/#experience$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "cs");
  });

  test("an explicit choice hides it", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "lang", value: "en", url: baseURL! }]);
    await page.goto("/en/");
    await page.waitForTimeout(500);
    await expect(suggestPanel(page)).toHaveCount(0);
  });

  test.describe("phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

    test("strip on the bottom edge, lifted by --consent-space (phase 2 hook)", async ({ page }) => {
      await page.goto("/en/");
      const panel = suggestPanel(page);
      await expect(panel).toHaveAttribute("data-state", "in");
      const bottom = async () => {
        const box = (await panel.boundingBox())!;
        return Math.round(box.y + box.height);
      };
      // after the slide-in
      await expect.poll(bottom).toBe(844);
      const box = (await panel.boundingBox())!;
      expect(box.x).toBe(0);
      expect(box.width).toBe(390);
      for (const button of await panel.locator("a, button").all()) {
        expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      await page.evaluate(() => document.documentElement.style.setProperty("--consent-space", "120px"));
      await expect.poll(bottom).toBe(844 - 120);
    });
  });

  for (const width of [320, 360, 390]) {
    test.describe(`${width} px wide`, () => {
      test.use({ viewport: { width, height: 640 }, isMobile: true, hasTouch: true });

      test("both buttons on one row, 44 px tall, full names for screen readers", async ({ page }) => {
        await page.goto("/en/");
        const panel = suggestPanel(page);
        await expect(panel).toHaveAttribute("data-state", "in");
        const link = panel.getByRole("link");
        const button = panel.getByRole("button");
        await expect(link).toHaveAccessibleName("Přepnout do češtiny");
        await expect(button).toHaveAccessibleName("Zůstat v\u00a0angličtině");
        const [l, b] = [(await link.boundingBox())!, (await button.boundingBox())!];
        // same row (layout position; the panel may still be sliding in)
        const top = (el: HTMLElement) => el.offsetTop;
        expect(await link.evaluate(top)).toBe(await button.evaluate(top));
        expect(Math.min(l.height, b.height)).toBeGreaterThanOrEqual(44);
        expect((await panel.boundingBox())!.height).toBeLessThan(110);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      });
    });
  }
});

test.describe("English browser that also lists Czech, outside Czechia", () => {
  test.use({ locale: "en-US", timezoneId: "America/New_York" });
  test.beforeEach(async ({ context }) => browserLanguages(context, ["en-US", "en", "cs"]));

  test("shows the panel", async ({ page }) => {
    await page.goto("/en/");
    await expect(suggestPanel(page)).toHaveAttribute("data-state", "in");
  });
});

test.describe("English browser outside Czechia", () => {
  test.use({ locale: "en-US", timezoneId: "America/New_York" });

  test("no panel", async ({ page }) => {
    await page.goto("/en/");
    await page.waitForTimeout(500);
    await expect(suggestPanel(page)).toHaveCount(0);
  });
});

test.describe("Czech browser", () => {
  test.use({ locale: "cs-CZ", timezoneId: "Europe/Prague" });

  test("gets Czech at / and no panel", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "cs");
    await page.waitForTimeout(500);
    await expect(suggestPanel(page)).toHaveCount(0);
  });
});
