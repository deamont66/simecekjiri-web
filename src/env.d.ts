// Build-time variables (see .env and src/scripts/config.ts)
interface ImportMetaEnv {
  readonly PUBLIC_POSTHOG_KEY?: string;
  readonly PUBLIC_POSTHOG_HOST?: string;
  /** "1": also load PostHog under `astro dev` (off by default, so dev sends no events) */
  readonly PUBLIC_POSTHOG_DEV?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
