// Cookie bar, settings dialog and PostHog in each consent state (plan 2.2, 2.3).
// PostHog's hosts are answered by stubPostHog() (helpers.ts): nothing here
// reaches the real project. Requests are decoded, so the tests can look at the
// events themselves.
//
// The required behaviour:
//   no decision / rejected  events still go out (cookieless), and PostHog keeps
//                           NOTHING in cookies, localStorage or sessionStorage
//   accepted                PostHog's cookie + storage, session replay requests
//   withdrawn               back to cookieless, PostHog's storage deleted
import {
  test,
  expect,
  NO_STORAGE,
  REGULAR_UA,
  asRegularBrowser,
  consentBar,
  hasAnalytics,
  isPostHogKey,
  posthogStorage,
  recordStorageWrites,
  suggestPanel,
  type PostHogRequest,
} from "./helpers";

const isEventBatch = (r: PostHogRequest) => /^\/(e|i\/v0\/e)\/?$/.test(r.path);
const isReplay = (r: PostHogRequest) => r.path.startsWith("/s");
const events = (requests: PostHogRequest[]) => requests.flatMap((r) => r.events);
const eventNames = (requests: PostHogRequest[]) => events(requests).map((e) => e.event);

test.use({ consentRecord: null, userAgent: REGULAR_UA, locale: "cs-CZ", timezoneId: "Europe/Prague" });
test.beforeEach(async ({ context, page }) => {
  await asRegularBrowser(context);
  await page.goto("/");
  test.skip(!(await hasAnalytics(page)), "built without PUBLIC_POSTHOG_KEY (see 'without a PostHog key' below)");
});

test.describe("no decision yet", () => {
  test("bar with Reject and Accept equally prominent, Settings as the third option", async ({ page }) => {
    const bar = consentBar(page);
    await expect(bar).toBeVisible();
    await expect(bar).toHaveAttribute("aria-label", "Souhlas s\u00a0cookies");
    const reject = bar.getByRole("button", { name: "Odmítnout" });
    const accept = bar.getByRole("button", { name: "Přijmout" });
    await expect(bar.getByRole("button", { name: "Nastavení" })).toBeVisible();
    const [r, a] = [(await reject.boundingBox())!, (await accept.boundingBox())!];
    expect(r.height).toBe(a.height);
    // same row (layout position: the bar may still be sliding in)
    const top = (el: HTMLElement) => el.offsetTop;
    expect(await reject.evaluate(top)).toBe(await accept.evaluate(top));
    for (const prop of ["font-size", "font-weight", "border-top-color", "background-color", "color"]) {
      const style = (el: Element, p: string) => getComputedStyle(el).getPropertyValue(p);
      expect(await reject.evaluate(style, prop), prop).toBe(await accept.evaluate(style, prop));
    }
    // published for the language suggestion panel
    const space = await page.evaluate(() => document.documentElement.style.getPropertyValue("--consent-space"));
    expect(Math.abs(parseFloat(space) - (await bar.boundingBox())!.height)).toBeLessThanOrEqual(1);
  });

  test("cookieless: pageview is sent, nothing is stored", async ({ page, context, posthog }) => {
    const writes = await recordStorageWrites(context);
    await page.reload();
    await expect.poll(() => eventNames(posthog), { timeout: 10_000 }).toContain("$pageview");
    const pageview = events(posthog).find((e) => e.event === "$pageview")!;
    expect(pageview.properties.$cookieless_mode).toBe(true);
    expect(pageview.properties.locale).toBe("cs");
    expect(pageview.properties.env).toBe("local");
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(1500);
    expect(await posthogStorage(page, context)).toEqual(NO_STORAGE);
    // PostHog only probes whether storage works (write + delete in the same moment)
    expect(writes.filter((w) => isPostHogKey(w.split(" ")[1] ?? ""))).toEqual([]);
    expect(posthog.filter(isReplay)).toEqual([]);
  });

  test("no consent record is written until the visitor decides", async ({ page }) => {
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => localStorage.getItem("consent"))).toBeNull();
  });
});

test.describe("reject", () => {
  test("hides the bar, keeps counting cookieless, stores only our record", async ({ page, context, posthog }) => {
    // by keyboard: focus must not fall back to <body> when the bar goes away
    await consentBar(page).getByRole("button", { name: "Odmítnout" }).focus();
    await page.keyboard.press("Enter");
    await expect(consentBar(page)).toBeHidden();
    await expect(page.locator("#main")).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.style.getPropertyValue("--consent-space"))).toBe("0px");
    const record = JSON.parse((await page.evaluate(() => localStorage.getItem("consent")))!);
    expect(record).toMatchObject({ version: 1, analytics: false });

    await expect.poll(() => eventNames(posthog), { timeout: 10_000 }).toContain("consent_changed");
    expect(events(posthog).find((e) => e.event === "consent_changed")!.properties.analytics).toBe(false);
    expect(await posthogStorage(page, context)).toEqual(NO_STORAGE);

    await page.reload();
    await expect(consentBar(page)).toBeHidden();
    await expect.poll(() => eventNames(posthog).filter((e) => e === "$pageview").length, { timeout: 10_000 }).toBe(2);
    expect(await posthogStorage(page, context)).toEqual(NO_STORAGE);
    expect(posthog.filter(isReplay)).toEqual([]);
  });
});

test.describe("accept, then withdraw", () => {
  test.setTimeout(60_000);

  test("cookies + replay after accepting; all PostHog storage gone after withdrawing", async ({
    page,
    context,
    posthog,
  }) => {
    // let PostHog load cookieless first, as for a real visitor
    await expect.poll(() => eventNames(posthog), { timeout: 10_000 }).toContain("$pageview");

    await consentBar(page).getByRole("button", { name: "Přijmout" }).click();
    await expect(consentBar(page)).toBeHidden();
    // PostHog's identity cookie: ph_<project token>_posthog
    await expect
      .poll(async () => (await posthogStorage(page, context)).cookies.some((c) => /^ph_.+_posthog$/.test(c)), {
        timeout: 10_000,
      })
      .toBe(true);
    const stored = await posthogStorage(page, context);
    expect(stored.localStorage.length).toBeGreaterThan(0);
    expect(eventNames(posthog)).toEqual(expect.arrayContaining(["$opt_in", "consent_changed"]));

    // session replay starts (snapshots are flushed every few seconds)
    for (let i = 0; i < 6; i++) {
      await page.mouse.move(100 + i * 40, 300);
      await page.mouse.wheel(0, 250);
      await page.waitForTimeout(400);
    }
    await expect.poll(() => posthog.filter(isReplay).length, { timeout: 20_000 }).toBeGreaterThan(0);
    const consented = events(posthog).filter((e) => e.event === "consent_changed").at(-1)!;
    expect(consented.properties.$cookieless_mode).toBeFalsy();
    expect(consented.properties.distinct_id).not.toBe("$posthog_cookieless");

    // still accepted after a reload, no bar
    await page.reload();
    await expect(consentBar(page)).toBeHidden();
    await expect.poll(async () => (await posthogStorage(page, context)).cookies.length, { timeout: 10_000 }).toBeGreaterThan(0);

    // withdraw in the settings dialog (footer link)
    const before = posthog.length;
    await page.locator("[data-cookie-settings]").click();
    const dialog = page.getByRole("dialog", { name: "Nastavení cookies" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("checkbox", { name: "Povolit analytické cookies" })).toBeChecked();
    await dialog.getByRole("checkbox", { name: "Povolit analytické cookies" }).uncheck();
    await dialog.getByRole("button", { name: "Uložit" }).click();
    await expect(dialog).toBeHidden();
    await expect.poll(() => posthogStorage(page, context), { timeout: 5_000 }).toEqual(NO_STORAGE);

    // ... and PostHog keeps counting, cookieless
    await expect
      .poll(() => events(posthog.slice(before)).some((e) => e.event === "consent_changed"), { timeout: 10_000 })
      .toBe(true);
    const withdrawn = events(posthog.slice(before)).find((e) => e.event === "consent_changed")!;
    expect(withdrawn.properties.analytics).toBe(false);
    expect(withdrawn.properties.$cookieless_mode).toBe(true);

    const replaysBefore = posthog.filter(isReplay).length;
    await page.reload();
    await expect.poll(() => eventNames(posthog.slice(before)).filter((e) => e === "$pageview").length, { timeout: 10_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(3000);
    expect(await posthogStorage(page, context)).toEqual(NO_STORAGE);
    expect(posthog.filter(isReplay).length).toBe(replaysBefore);
  });
});

test.describe("settings dialog", () => {
  test("opens from the bar, nothing pre-ticked, Escape closes and returns focus", async ({ page }) => {
    const settings = consentBar(page).getByRole("button", { name: "Nastavení" });
    await settings.click();
    const dialog = page.getByRole("dialog", { name: "Nastavení cookies" });
    await expect(dialog).toBeVisible();
    const box = (await dialog.boundingBox())!;
    const viewport = page.viewportSize()!;
    expect(Math.abs(box.x + box.width / 2 - viewport.width / 2), "centred").toBeLessThanOrEqual(2);
    const analytics = dialog.getByRole("checkbox", { name: "Povolit analytické cookies" });
    await expect(analytics).not.toBeChecked();
    await expect(analytics).toBeFocused();
    await expect(dialog.getByRole("checkbox").first()).toBeDisabled(); // necessary: always on
    for (const name of ["Uložit", "Přijmout vše", "Odmítnout vše"]) {
      await expect(dialog.getByRole("button", { name })).toBeVisible();
    }
    // privacy notice: controller and contact from PROFILE, PostHog as processor
    const privacy = dialog.locator("[data-consent-privacy]");
    await expect(privacy).toContainText("Správcem údajů je provozovatel stránky, Jiří Šimeček.");
    await expect(privacy).toContainText("PostHog (EU cloud)");
    await expect(privacy.getByRole("link", { name: "me@simecekjiri.cz" })).toHaveAttribute("href", "mailto:me@simecekjiri.cz");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(settings).toBeFocused();
    await expect(consentBar(page)).toBeVisible(); // closing is not a decision
  });

  test("backdrop click closes; Accept all decides", async ({ page }) => {
    await consentBar(page).getByRole("button", { name: "Nastavení" }).click();
    const dialog = page.getByRole("dialog");
    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
    await consentBar(page).getByRole("button", { name: "Nastavení" }).click();
    await dialog.getByRole("button", { name: "Přijmout vše" }).click();
    await expect(dialog).toBeHidden();
    await expect(consentBar(page)).toBeHidden();
    // the opener (the bar's Settings button) is gone: focus continues in the page
    await expect(page.locator("#main")).toBeFocused();
    expect(JSON.parse((await page.evaluate(() => localStorage.getItem("consent")))!).analytics).toBe(true);
  });

  test("English copy on /en/", async ({ page }) => {
    await page.goto("/en/");
    await expect(consentBar(page).getByRole("button", { name: "Reject" })).toBeVisible();
    await expect(consentBar(page).getByRole("button", { name: "Accept" })).toBeVisible();
    await expect(page.locator("[data-cookie-settings]")).toHaveAccessibleName("cookie settings");
    await page.locator("[data-cookie-settings]").click();
    const dialog = page.getByRole("dialog", { name: "Cookie settings" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("[data-consent-privacy]")).toContainText("The controller of the data is Jiří Šimeček");
    await expect(dialog.getByRole("link", { name: "me@simecekjiri.cz" })).toBeVisible();
  });
});

test.describe("custom events", () => {
  test("CV download, contact clicks and the page locale", async ({ page, posthog }) => {
    await expect.poll(() => eventNames(posthog), { timeout: 10_000 }).toContain("$pageview");
    // keep the page: these links would leave it
    await page.evaluate(() =>
      addEventListener("click", (e) => (e.target as Element).closest("a[data-track]") && e.preventDefault()),
    );
    await page.locator('a[data-track="cv_downloaded"]').click();
    await page.locator('a[data-track-method="email"]').click();
    await page.locator('a[data-track-method="linkedin"]').click();
    await page.locator('a[data-track-method="github"]').click();
    await expect
      .poll(() => events(posthog).filter((e) => ["cv_downloaded", "contact_clicked"].includes(e.event)).length, {
        timeout: 10_000,
      })
      .toBe(4);
    const methods = events(posthog)
      .filter((e) => e.event === "contact_clicked")
      .map((e) => e.properties.method);
    expect(methods.sort()).toEqual(["email", "github", "linkedin"]);
    for (const e of events(posthog)) expect(e.properties.locale).toBe("cs");
  });

  test("language switch", async ({ page, posthog }) => {
    await expect.poll(() => eventNames(posthog), { timeout: 10_000 }).toContain("$pageview");
    await page.locator('header a[data-lang-switch="en"]').click();
    await expect(page).toHaveURL(/\/en\/$/);
    await expect
      .poll(() => events(posthog).find((e) => e.event === "language_switched")?.properties, { timeout: 10_000 })
      .toMatchObject({ from: "cs", to: "en" });
  });
});

test.describe("next to the language suggestion panel (phone)", () => {
  test.use({ locale: "en-US", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("panel sits on the bar, both below the hero; bar at most 30% of the screen", async ({ page, posthog }) => {
    await page.goto("/en/");
    const panel = suggestPanel(page);
    const bar = consentBar(page);
    await expect(panel).toHaveAttribute("data-state", "in");
    await expect(bar).toBeVisible();
    await page.waitForTimeout(500); // slide-in
    const p = (await panel.boundingBox())!;
    const b = (await bar.boundingBox())!;
    expect(b.height).toBeLessThanOrEqual(844 * 0.3);
    expect(Math.abs(p.y + p.height - b.y)).toBeLessThanOrEqual(1);
    // DOM (reading/tab) order = visual order: panel, then bar
    expect(await page.evaluate(() => {
      const panel = document.querySelector("section.locale-suggest")!;
      const bar = document.querySelector("[data-consent-bar]")!;
      return panel.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING;
    })).toBeTruthy();
    const tagline = (await page.locator("h1 + p").boundingBox())!;
    expect(tagline.y + tagline.height).toBeLessThan(p.y);

    // a decision drops the panel down onto the bottom edge; keyboard focus moves to the panel
    await bar.getByRole("button", { name: "Reject" }).focus();
    await page.keyboard.press("Enter");
    await expect(panel.getByRole("link")).toBeFocused();
    await expect.poll(async () => Math.round((await panel.boundingBox())!.y + (await panel.boundingBox())!.height)).toBe(844);
    await expect.poll(() => eventNames(posthog), { timeout: 10_000 }).toContain("locale_suggestion");
    expect(events(posthog).find((e) => e.event === "locale_suggestion")!.properties.action).toBe("shown");
  });

  test("Escape in the open dialog closes only the dialog, not the panel", async ({ page }) => {
    await page.goto("/en/");
    await expect(suggestPanel(page)).toHaveAttribute("data-state", "in");
    await consentBar(page).getByRole("button", { name: "Settings" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(suggestPanel(page)).toHaveAttribute("data-state", "in");
  });
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
]) {
  test.describe(`small phone ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, isMobile: true, hasTouch: true });

    for (const path of ["/", "/en/"]) {
      test(`${path}: all three choices on one row, bar within 30% of the screen`, async ({ page }) => {
        await page.goto(path);
        const bar = consentBar(page);
        await expect(bar).toBeVisible();
        const tops = await bar.getByRole("button").evaluateAll((buttons) =>
          buttons.map((b) => Math.round(b.getBoundingClientRect().top)),
        );
        expect(new Set(tops).size).toBe(1);
        expect((await bar.boundingBox())!.height).toBeLessThanOrEqual(viewport.height * 0.3 + 1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      });

      test(`${path}: the settings dialog fits the screen and scrolls to its last button`, async ({ page }) => {
        await page.goto(path);
        await consentBar(page).getByRole("button").nth(2).click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        const box = (await dialog.boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
        expect(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(0);
        const last = dialog.getByRole("button").last();
        await last.scrollIntoViewIfNeeded();
        await expect(last).toBeInViewport({ ratio: 1 });
        await expect(dialog.locator("[data-consent-privacy]")).toBeVisible();
      });
    }
  });
}

test.describe("site data blocked (storage throws)", () => {
  test("PostHog still starts and counts the visit cookieless, no page error", async ({ page: first, context, posthog }) => {
    await first.close(); // opened by beforeEach with working storage
    posthog.length = 0;
    await context.addInitScript(() => {
      for (const name of ["localStorage", "sessionStorage"]) {
        Object.defineProperty(window, name, {
          get() {
            throw new DOMException("The operation is insecure.", "SecurityError");
          },
        });
      }
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "warning" && /analytics did not start/.test(m.text()) && errors.push(m.text()));
    await page.goto("/");
    await expect(consentBar(page)).toBeVisible();
    await expect.poll(() => eventNames(posthog), { timeout: 10_000 }).toContain("$pageview");
    expect(events(posthog).find((e) => e.event === "$pageview")!.properties.$cookieless_mode).toBe(true);
    // a decision still works for this page view (kept in memory)
    await consentBar(page).getByRole("button", { name: "Odmítnout" }).click();
    await expect(consentBar(page)).toBeHidden();
    await expect.poll(() => eventNames(posthog), { timeout: 10_000 }).toContain("consent_changed");
    expect(errors).toEqual([]);
  });
});
