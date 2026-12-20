// `task e2e:screenshots`: first screen and full page of both languages at
// common widths, plus the first screen with the cookie bar (when the build has
// analytics) and the English page with the "switch to Czech" panel (+ bar).
// Output: e2e/screenshots/ (git-ignored). For looking at, not asserting.
// PostHog is stubbed (tests/helpers.ts): nothing reaches the real project.
import { test, type Browser, type BrowserContextOptions } from "@playwright/test";
import { stubPostHog } from "./tests/helpers";

/** A context with PostHog stubbed; `decided` stores a cookie decision so the bar stays hidden. */
async function newContext(browser: Browser, options: BrowserContextOptions, decided: boolean) {
  const context = await browser.newContext(options);
  await stubPostHog(context);
  if (decided) {
    await context.addInitScript(() =>
      localStorage.setItem("consent", JSON.stringify({ version: 1, timestamp: new Date().toISOString(), analytics: false })),
    );
  }
  return context;
}

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
];
const DIR = process.env.SCREENSHOT_DIR ?? "screenshots";

for (const viewport of VIEWPORTS) {
  for (const locale of ["cs", "en"] as const) {
    test(`${locale} ${viewport.width}`, async ({ browser }) => {
      const context = await newContext(browser, {
        viewport,
        // a phone-like device scale on small widths, so images are judged at real sharpness
        deviceScaleFactor: viewport.width < 768 ? 3 : 1,
        isMobile: viewport.width < 768,
        hasTouch: viewport.width < 768,
        locale: locale === "cs" ? "cs-CZ" : "en-US",
        timezoneId: "America/New_York",
        reducedMotion: "reduce",
      }, true);
      // pin the language so the panel does not show (it has its own shots below)
      await context.addCookies([{ name: "lang", value: locale, url: test.info().project.use.baseURL! }]);
      const page = await context.newPage();
      await page.goto(locale === "cs" ? "/" : "/en/");
      await page.evaluate(() => document.fonts.ready);
      const name = `${locale}-${viewport.width}`;
      await page.screenshot({ path: `${DIR}/${name}-first.png` });
      await page.screenshot({ path: `${DIR}/${name}-full.png`, fullPage: true });
      await context.close();
    });

    test(`${locale} ${viewport.width} with cookie bar`, async ({ browser }) => {
      const context = await newContext(browser, {
        viewport,
        deviceScaleFactor: viewport.width < 768 ? 3 : 1,
        isMobile: viewport.width < 768,
        hasTouch: viewport.width < 768,
        locale: locale === "cs" ? "cs-CZ" : "en-US",
        timezoneId: "America/New_York",
        reducedMotion: "reduce",
      }, false);
      await context.addCookies([{ name: "lang", value: locale, url: test.info().project.use.baseURL! }]);
      const page = await context.newPage();
      await page.goto(locale === "cs" ? "/" : "/en/");
      test.skip((await page.locator("template[data-consent-template]").count()) === 0, "built without analytics");
      await page.locator("[data-consent-bar]").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `${DIR}/${locale}-${viewport.width}-cookiebar-first.png` });
      await context.close();
    });
  }

  for (const withBar of [false, true]) {
    test(`en ${viewport.width} with suggestion panel${withBar ? " and cookie bar" : ""}`, async ({ browser }) => {
      const context = await newContext(
        browser,
        {
          viewport,
          deviceScaleFactor: viewport.width < 768 ? 3 : 1,
          isMobile: viewport.width < 768,
          hasTouch: viewport.width < 768,
          locale: "en-US",
          timezoneId: "Europe/Prague",
          reducedMotion: "reduce",
        },
        !withBar,
      );
      const page = await context.newPage();
      await page.goto("/en/");
      if (withBar) {
        test.skip((await page.locator("template[data-consent-template]").count()) === 0, "built without analytics");
        await page.locator("[data-consent-bar]").waitFor();
      }
      await page.locator("section.locale-suggest[data-state=in]").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${DIR}/en-${viewport.width}-suggest${withBar ? "-cookiebar" : ""}-first.png` });
      await context.close();
    });
  }
}
