// Build-time configuration of the analytics, read from the environment by Vite
// (committed defaults in .env; a variable set in the build environment wins,
// and an EMPTY PUBLIC_POSTHOG_KEY switches analytics off entirely).
// The key is PostHog's public project token: it ends up in the browser anyway.

/** PostHog project token ("phc_…"); "" = no analytics, no cookie bar. */
export const POSTHOG_KEY: string = (import.meta.env.PUBLIC_POSTHOG_KEY ?? "").trim();

/** PostHog ingestion host (EU cloud). The CSP's connect-src allows https://*.posthog.com. */
export const POSTHOG_HOST: string = (import.meta.env.PUBLIC_POSTHOG_HOST ?? "").trim() || "https://eu.i.posthog.com";

/** The production host (from `site` in astro.config.mjs); events from anywhere else get `env: "local"`. */
export const PRODUCTION_HOST: string = new URL(import.meta.env.SITE ?? "https://simecekjiri.cz").hostname;

/** Renders the cookie bar and the analytics script (CvPage.astro). */
export const ANALYTICS_ENABLED = POSTHOG_KEY !== "";
