import { gunzipSync } from "node:zlib";
import { test as base, expect, type BrowserContext, type Page } from "@playwright/test";

export { expect };
export const PHONE_WIDTHS = [320, 360, 390, 430];

export type ConsentRecord = "accepted" | "rejected" | null;

/**
 * `test` that
 *   - fails on any Content-Security-Policy violation: the production image sends
 *     the real CSP, so this catches inline code or foreign hosts;
 *   - never talks to the real PostHog project: its hosts are answered here and
 *     every request is recorded in `posthog` (see stubPostHog);
 *   - starts with a stored cookie decision (`consentRecord`, default "rejected"),
 *     so tests about other things see the page without the cookie bar. Tests of
 *     the bar use `test.use({ consentRecord: null })`.
 */
export const test = base.extend<{
  cspViolations: string[];
  posthog: PostHogRequest[];
  consentRecord: ConsentRecord;
}>({
  consentRecord: ["rejected", { option: true }],
  cspViolations: [
    async ({ context }, use) => {
      const violations: string[] = [];
      await context.exposeBinding("__reportCsp", (_source, text: string) => violations.push(text));
      await context.addInitScript(() => {
        document.addEventListener("securitypolicyviolation", (e) =>
          (window as unknown as { __reportCsp: (t: string) => void }).__reportCsp(
            `${e.violatedDirective} ${e.blockedURI} on ${location.pathname}`,
          ),
        );
      });
      context.on("console", (msg) => {
        if (/Content Security Policy/i.test(msg.text())) violations.push(msg.text());
      });
      await use(violations);
      expect(violations, "CSP violations").toEqual([]);
    },
    { auto: true },
  ],
  posthog: [
    async ({ context }, use) => {
      await use(await stubPostHog(context));
    },
    { auto: true },
  ],
  context: async ({ context, consentRecord }, use) => {
    if (consentRecord) {
      // only when there is no decision yet, so a decision made in the test survives reloads
      await context.addInitScript((analytics) => {
        try {
          if (!localStorage.getItem("consent")) {
            localStorage.setItem(
              "consent",
              JSON.stringify({ version: 1, timestamp: new Date().toISOString(), analytics }),
            );
          }
        } catch {
          // opaque origins (about:blank) have no storage
        }
      }, consentRecord === "accepted");
    }
    await use(context);
  },
});

// ---------------------------------------------------------------------------
// PostHog (src/scripts/posthog.ts)

export const POSTHOG_HOST = "https://eu.i.posthog.com";
export const POSTHOG_ASSETS = "https://eu-assets.i.posthog.com";

/** What the project's remote config looks like (trimmed): replay on, the rest local. */
const POSTHOG_REMOTE_CONFIG = {
  analytics: { endpoint: "/i/v0/e/" },
  capturePerformance: { network_timing: true, web_vitals: true, web_vitals_allowed_metrics: null },
  defaultIdentifiedOnly: true,
  elementsChainAsString: true,
  hasFeatureFlags: false,
  heatmaps: { captureMode: "url_allowlist", urlAllowlist: [], urlAllowlistEnforced: false },
  sessionRecording: {
    endpoint: "/s/",
    recorderVersion: "v2",
    consoleLogRecordingEnabled: true,
    recordCanvas: false,
    scriptConfig: { script: "posthog-recorder" },
    version: 1,
  },
  siteApps: [],
  supportedCompression: ["gzip", "gzip-js"],
  surveys: false,
};

export interface PostHogEvent {
  event: string;
  properties: Record<string, unknown>;
}
export interface PostHogRequest {
  url: string;
  path: string;
  /** decoded events of an event batch (empty for replay/config requests) */
  events: PostHogEvent[];
}

/** Body of a PostHog request: gzip (`compression=gzip-js`), base64 form data or plain JSON. */
function decodeEvents(url: URL, body: Buffer | null): PostHogEvent[] {
  if (!body?.length) return [];
  try {
    let text: string;
    if (url.searchParams.get("compression") === "gzip-js" || (body[0] === 0x1f && body[1] === 0x8b)) {
      text = gunzipSync(body).toString("utf8");
    } else {
      text = body.toString("utf8");
      if (text.startsWith("data=")) text = Buffer.from(decodeURIComponent(text.slice(5)), "base64").toString("utf8");
    }
    const parsed = JSON.parse(text);
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.batch) ? parsed.batch : [parsed];
    return list.filter((e: PostHogEvent) => typeof e?.event === "string");
  } catch {
    return [];
  }
}

/** Answers PostHog's hosts locally and records the requests (nothing reaches the real project). */
export async function stubPostHog(context: BrowserContext) {
  const requests: PostHogRequest[] = [];
  const cors = (origin: string | undefined) => ({
    "access-control-allow-origin": origin ?? "*",
    "access-control-allow-credentials": "true",
  });
  await context.route(`${POSTHOG_ASSETS}/**`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: cors(route.request().headers()["origin"]),
      body: JSON.stringify(POSTHOG_REMOTE_CONFIG),
    }),
  );
  await context.route(`${POSTHOG_HOST}/**`, (route) => {
    const request = route.request();
    const url = new URL(request.url());
    requests.push({ url: url.href, path: url.pathname, events: decodeEvents(url, request.postDataBuffer()) });
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: cors(request.headers()["origin"]),
      body: "{}",
    });
  });
  return requests;
}

/** PostHog drops events from automated browsers (navigator.webdriver, "Headless" UA). */
export async function asRegularBrowser(context: BrowserContext) {
  await context.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
    Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => undefined });
  });
}
export const REGULAR_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

export const isPostHogKey = (key: string) => key.startsWith("ph_") || key.startsWith("__ph");

/** PostHog's entries in cookies, localStorage and sessionStorage of the current page. */
export async function posthogStorage(page: Page, context: BrowserContext) {
  const cookies = (await context.cookies()).map((c) => c.name).filter(isPostHogKey);
  const storage = await page.evaluate(() => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
  }));
  return {
    cookies,
    localStorage: storage.local.filter(isPostHogKey),
    sessionStorage: storage.session.filter(isPostHogKey),
  };
}
export const NO_STORAGE = { cookies: [], localStorage: [], sessionStorage: [] };

/** Records every cookie / Web Storage write the page makes (also writes that are undone right away). */
export async function recordStorageWrites(context: BrowserContext) {
  const writes: string[] = [];
  await context.exposeBinding("__reportWrite", (_source, text: string) => writes.push(text));
  await context.addInitScript(() => {
    const report = (text: string) => (window as unknown as { __reportWrite: (t: string) => void }).__reportWrite(text);
    const cookie = Object.getOwnPropertyDescriptor(Document.prototype, "cookie")!;
    Object.defineProperty(document, "cookie", {
      configurable: true,
      get: () => cookie.get!.call(document),
      set: (value: string) => {
        report(`cookie ${String(value).split("=")[0]}`);
        cookie.set!.call(document, value);
      },
    });
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      report(`${this === localStorage ? "localStorage" : "sessionStorage"} ${key}`);
      return setItem.call(this, key, value);
    };
  });
  return writes;
}

/** True when the build has analytics (a PostHog key): the cookie bar template is in the page. */
export async function hasAnalytics(page: Page) {
  return (await page.locator("template[data-consent-template]").count()) > 0;
}

export const consentBar = (page: Page) => page.locator("[data-consent-bar]");

/** Makes navigator.languages report this list (Accept-Language comes from the `locale` option). */
export async function browserLanguages(context: BrowserContext, languages: string[]) {
  await context.addInitScript((langs) => {
    Object.defineProperty(navigator, "languages", { get: () => langs });
    Object.defineProperty(navigator, "language", { get: () => langs[0] });
  }, languages);
}

export async function langCookie(context: BrowserContext) {
  return (await context.cookies()).find((c) => c.name === "lang")?.value;
}

export async function setLangCookie(context: BrowserContext, value: "cs" | "en", baseURL: string) {
  await context.addCookies([{ name: "lang", value, url: baseURL }]);
}

export const suggestPanel = (page: Page) => page.locator("section.locale-suggest");
