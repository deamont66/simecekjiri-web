// PostHog, loaded lazily by src/scripts/analytics.ts after the page is idle (a
// separate chunk: nothing of it is in the page's initial JavaScript).
//
// Consent model (cookieless_mode "on_reject", see README "Analytics"):
//   no decision / rejected  PostHog is "opted out by default": it still sends
//                           events, without cookies or browser storage; PostHog
//                           counts visitors with a daily-salted server-side hash.
//                           We never call opt_out_capturing() for a rejection,
//                           because that would store PostHog's own "denied" flag
//                           in localStorage: our consent record is the only one.
//   accepted                opt_in_capturing(): cookie + localStorage identity,
//                           session replay, everything below.
//   withdrawn               opt_out_capturing() (stops replay, back to cookieless),
//                           then every PostHog cookie/storage key is deleted.
//
// Strict CSP: the "no-external" build never injects <script> tags; the
// extensions it would download are bundled here instead, so script-src stays
// 'self'. The slim core + only the extension classes we use keeps the chunk
// ~107 KB gzipped instead of ~143 KB. The session recorder (the biggest part)
// is only fetched once there is consent, as its own chunk.
import posthog from "posthog-js/dist/module.slim.no-external";
import { AnalyticsExtensions, ErrorTrackingExtensions, SessionReplayExtensions } from "posthog-js/dist/extension-bundles";
import "posthog-js/dist/exception-autocapture";
import "posthog-js/dist/web-vitals-with-attribution";
import "posthog-js/dist/dead-clicks-autocapture";
import { POSTHOG_HOST, POSTHOG_KEY, PRODUCTION_HOST } from "./config";
import type { TrackProps } from "./track";

let recorder: Promise<unknown> | null = null;
const loadRecorder = () => (recorder ??= import("posthog-js/dist/posthog-recorder"));

/** Deletes everything PostHog keeps in this browser (cookies, localStorage, sessionStorage). */
export function purgePostHogStorage() {
  const isPostHogKey = (key: string) => key.startsWith("ph_") || key.startsWith("__ph");
  for (const name of ["localStorage", "sessionStorage"] as const) {
    try {
      // the getter itself throws when the visitor blocks site data
      const storage = globalThis[name];
      for (const key of Object.keys(storage)) if (isPostHogKey(key)) storage.removeItem(key);
    } catch {
      // storage blocked: nothing stored there either
    }
  }
  // PostHog sets its cookie on the parent domain (cross_subdomain_cookie), so
  // expire it there and on the exact host.
  const host = location.hostname;
  const parts = host.split(".");
  const domains = ["", host, ...parts.slice(1).map((_, i) => parts.slice(i + 1).join("."))].filter(
    (d) => d === "" || d.includes("."),
  );
  let cookies: string[] = [];
  try {
    cookies = document.cookie.split(";");
  } catch {
    // cookies blocked
  }
  for (const cookie of cookies) {
    const name = cookie.split("=")[0]?.trim() ?? "";
    if (!isPostHogKey(name)) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/${domain ? `; Domain=${domain}` : ""}`;
    }
  }
}

/** Starts PostHog in the state that matches the visitor's consent. */
export async function start(analytics: boolean) {
  if (analytics) await loadRecorder();
  // Our record is the source of truth: no consent = no PostHog storage at all
  // (also clears what an expired consent left behind).
  else purgePostHogStorage();

  const locale = document.documentElement.lang;
  const isLocal = location.hostname !== PRODUCTION_HOST;

  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    extensionClasses: { ...AnalyticsExtensions, ...ErrorTrackingExtensions, ...SessionReplayExtensions },
    // the date the PostHog project was created with; options below only change what differs
    defaults: "2026-08-30",
    cookieless_mode: "on_reject",
    // Without consent: cookieless right away. (With "on_reject" alone PostHog
    // would wait for an answer and drop the visit of everyone who ignores the bar.)
    opt_out_capturing_by_default: !analytics,
    persistence: "localStorage+cookie",
    // strict CSP: never inject remote scripts (extensions are bundled above)
    disable_external_dependency_loading: true,
    // every product the free plan has that makes sense on a static page
    autocapture: true,
    capture_pageview: true,
    capture_pageleave: true,
    rageclick: true,
    capture_dead_clicks: true,
    capture_heatmaps: true,
    capture_exceptions: true,
    capture_performance: { web_vitals: true, network_timing: true },
    enable_recording_console_log: true,
    // the page is public: replay shows its text, only form fields (there are none) are masked
    session_recording: { maskAllInputs: true },
    // no surveys, toolbar or site apps: they would need inline styles or remote scripts
    disable_surveys: true,
    opt_in_site_apps: false,
    // the page language and test traffic on every event (also custom ones)
    before_send: (event) => {
      if (!event) return event;
      event.properties.locale = locale;
      if (isLocal) event.properties.env = "local";
      return event;
    },
  });

  // Consent recorded by us but not (or no longer) by PostHog: re-apply it
  // without a second "$opt_in" event.
  if (analytics && posthog.get_explicit_consent_status() !== "granted") {
    posthog.opt_in_capturing({ captureEventName: false });
  }
}

/** Applies a consent decision made while the page is open. */
export async function applyConsent(analytics: boolean) {
  const granted = posthog.get_explicit_consent_status() === "granted";
  if (analytics && !granted) {
    await loadRecorder();
    posthog.opt_in_capturing();
  } else if (!analytics && granted) {
    // stops replay, drops the identity, continues cookieless
    posthog.opt_out_capturing();
    posthog.set_config({ opt_out_capturing_by_default: true });
    purgePostHogStorage();
  }
}

export function capture(name: string, props: TrackProps) {
  // beacon: the click may leave the page right away (language switch, PDF)
  posthog.capture(name, props, { transport: "sendBeacon" });
}
