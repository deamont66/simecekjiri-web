// A build without PUBLIC_POSTHOG_KEY (`PUBLIC_POSTHOG_KEY= task e2e`): no
// analytics code, no cookie bar, no cookie link, no requests to PostHog.
import { test, expect, hasAnalytics, consentBar } from "./helpers";

test.use({ consentRecord: null });

test("without a PostHog key: no bar, no cookie link, no PostHog", async ({ page, posthog }) => {
  const scripts: string[] = [];
  page.on("request", (r) => r.resourceType() === "script" && scripts.push(new URL(r.url()).pathname));
  await page.goto("/");
  test.skip(await hasAnalytics(page), "built with a PostHog key (covered by consent.spec.ts)");
  await page.waitForLoadState("load");
  await page.waitForTimeout(3000);
  await expect(consentBar(page)).toHaveCount(0);
  await expect(page.locator("[data-cookie-settings]")).toHaveCount(0);
  expect(posthog).toEqual([]);
  expect(scripts.filter((s) => /posthog/i.test(s))).toEqual([]);
});
