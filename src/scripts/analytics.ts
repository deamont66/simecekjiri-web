// Analytics entry point, included only when a PostHog key is configured
// (src/components/Consent.astro). Tiny on purpose: it shows the cookie bar
// right away and loads PostHog itself (src/scripts/posthog.ts, its own chunk)
// only once the page has loaded and the browser is idle, so it costs nothing
// for the first paint.
//
// Custom events (also sent cookieless, without consent):
//   cv_downloaded, contact_clicked {method}   clicks on [data-track="<event>"] (+ data-track-method)
//   language_switched {from,to}               src/scripts/locale.ts
//   locale_suggestion {action}                src/scripts/locale-suggest.ts
//   consent_changed {analytics}               here
// Every event also carries `locale` (and `env: "local"` off the production domain).
import { getConsent, initConsent, onConsentChange } from "./consent";
import { setTracker, track, type TrackProps } from "./track";

initConsent();

document.addEventListener("click", (event) => {
  const el = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-track]") : null;
  if (!el?.dataset.track) return;
  const props: TrackProps = {};
  if (el.dataset.trackMethod) props.method = el.dataset.trackMethod;
  track(el.dataset.track, props);
});

type PostHogModule = typeof import("./posthog");
let loading: Promise<PostHogModule> | null = null;

// `astro dev` does not send events to the real project unless asked to
// (PUBLIC_POSTHOG_DEV=1); the cookie bar still shows so it can be worked on.
const LOAD_IN_DEV = !!import.meta.env.PUBLIC_POSTHOG_DEV;

function load() {
  // Checked right here (not via config.ts) so that without a key the bundler
  // drops the import below and builds no PostHog chunks at all.
  if (!import.meta.env.PUBLIC_POSTHOG_KEY || (import.meta.env.DEV && !LOAD_IN_DEV)) return null;
  loading ??= import("./posthog").then(async (ph) => {
    await ph.start(getConsent().analytics);
    setTracker(ph.capture);
    return ph;
  });
  // analytics must never break the page
  loading.catch((error: unknown) => console.warn("analytics did not start", error));
  return loading;
}

onConsentChange(async ({ analytics }) => {
  // A decision before PostHog has loaded is simply read by start().
  try {
    if (loading) await (await loading).applyConsent(analytics);
  } catch {
    // reported by load()
  }
  track("consent_changed", { analytics });
});

function whenIdle() {
  if ("requestIdleCallback" in window) requestIdleCallback(() => void load(), { timeout: 3000 });
  else setTimeout(() => void load(), 1);
}
if (document.readyState === "complete") whenIdle();
else addEventListener("load", whenIdle, { once: true });
