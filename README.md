# simecekjiri.cz

Personal CV website of Jiří Šimeček: a single static page in Czech (`/`) and English (`/en/`), styled as a terminal window.

Stack: [Astro](https://astro.build) 7 (static output) · Tailwind CSS 4 (via `@tailwindcss/vite`) · self-hosted JetBrains Mono (Fontsource) · a few small scripts (`src/scripts/`: scroll animations, language cookie, "switch to Czech?" panel, cookie bar) · [PostHog](https://posthog.com) analytics (`posthog-js`, bundled and loaded lazily) · on Cloudflare, a tiny Worker that only picks the language of `/` (`src/worker.ts`). Production image: Caddy 2 (Alpine), non-root.

## Languages

- `/` is Czech, `/en/` is English (`/cs/` from the old layout redirects to `/` with 301).
- A request for exactly `/` is answered by the server (no client-side redirect, so search engines see both pages):
  1. query `?lang=cs` or `?lang=en` (exactly one `lang` parameter with one of those values; anything else is ignored) → an explicit choice that beats everything below. The response sets the `lang` cookie (`Path=/; Max-Age=31536000; SameSite=Lax`, plus `Secure` on https) and `Cache-Control: private, no-store`. `?lang=cs` gets the Czech page directly at `/?lang=cs` (no redirect: with cookies blocked, a redirect to `/` would send an English browser back to `/en/`; its canonical link is `/`). `?lang=en` gets a 302 to `/en/` with `lang` removed and the other parameters kept (re-encoded, keys sorted);
  2. cookie `lang=en` → 302 to `/en/`; cookie `lang=cs` → Czech page;
  3. no `Accept-Language` header (most crawlers) → Czech page;
  4. first browser language Czech or Slovak → Czech page;
  5. anything else → 302 to `/en/`.

  The rule is `pickLocale()` in `src/i18n/resolve.ts` (unit tests: `src/i18n/resolve.test.ts`, `src/worker.test.ts`), used by the Worker on Cloudflare; `docker/Caddyfile` repeats it as request matchers. `/en/` is never redirected. Links that switch to Czech (the CZ switcher on `/en/`, the suggestion panel, the 404 page) point to `/?lang=cs`, so switching works with JavaScript off or cookies blocked; with JavaScript, `src/scripts/locale.ts` also stores the cookie and removes `?lang=` from the address bar on arrival. Links to English are plain `/en/`. hreflang, canonical and the sitemap use the clean URLs.
- The `lang` cookie (1 year, `SameSite=Lax`) is written only when the visitor picks a language: the CZ/EN switcher or a button of the suggestion panel (`src/scripts/locale.ts`). It is a preference set by the visitor, not tracking, so it needs no consent.
- The English page shows a small "Tato stránka je i v češtině" panel (`src/scripts/locale-suggest.ts`) when there is no `lang` cookie and the browser lists Czech/Slovak anywhere or runs in the `Europe/Prague`/`Europe/Bratislava` time zone. Its markup and copy are in a `<template>` in `CvPage.astro` / `src/i18n`.

## Analytics (PostHog) and the cookie bar

PostHog EU cloud, project token in the committed `.env` (`PUBLIC_POSTHOG_KEY`, public by design; `PUBLIC_POSTHOG_HOST` = `https://eu.i.posthog.com`). Both the Cloudflare build and the Docker build read `.env`, so there is nothing to set in a dashboard. A value in the build environment wins: **an empty `PUBLIC_POSTHOG_KEY` builds the site without analytics** — no PostHog code, no cookie bar, no "cookie settings" link (CI checks both variants; `PUBLIC_POSTHOG_KEY= task e2e` runs the browser tests against such a build). To override on Cloudflare: Workers & Pages → `simecekjiri-web` → Settings → Build → Variables and secrets. For Docker: `docker build --build-arg PUBLIC_POSTHOG_KEY=… .`. Another PostHog host (e.g. the US cloud) needs no CSP change, as `connect-src` allows `https://*.posthog.com`; a reverse proxy on another domain would. The dev server (`astro dev`, `task dev`) shows the cookie bar but does not load PostHog, so working on the site sends nothing to the project; `PUBLIC_POSTHOG_DEV=1 task dev` loads it there too (events from anything but simecekjiri.cz are tagged `env: "local"`).

How it behaves (`src/scripts/consent.ts`, `analytics.ts`, `posthog.ts`):

| Visitor | PostHog | In the browser |
| --- | --- | --- |
| has not decided yet, or rejected | measures **anonymously, without cookies** (`cookieless_mode: "on_reject"` + `opt_out_capturing_by_default`): pages viewed, clicks (autocapture, dead/rage clicks), scroll depth (pageleave), loading speed (web vitals), errors and the custom events below; PostHog counts visitors with a daily-salted hash on its servers, so it cannot recognise anyone on another day | nothing from PostHog (no cookie, no localStorage/sessionStorage); our consent record after a decision |
| accepted | the same plus a random identifier that recognises repeat visits, and session replay (inputs masked) | PostHog's cookies `ph_<token>_posthog` / `…_cpm` (1 year) and localStorage/sessionStorage entries |
| withdrew consent (footer "cookie settings" link) | back to cookieless, replay stops | PostHog's cookies and storage are deleted |

- The cookie bar: Reject and Accept equally prominent, Settings opens a dialog with the two categories (necessary = the `lang` cookie and the consent record; analytics = PostHog). The decision is stored in `localStorage["consent"]` for 365 days; bump `CONSENT_VERSION` in `consent.ts` to ask everyone again. Copy: `consent` in `src/i18n/{cs,en}.ts`.
- PostHog is not in the page's initial JavaScript: `analytics.ts` (a few KB) shows the bar and imports `posthog.ts` after the page has loaded and the browser is idle; the session recorder is a separate chunk, loaded only with consent. The build uses PostHog's "no-external" bundle and bundles the extensions it would otherwise download, so the CSP keeps `script-src 'self'`; `connect-src` allows only `'self'` and `https://*.posthog.com` (EU ingestion `eu.i.posthog.com` and the project config from `eu-assets.i.posthog.com`).
- Custom events (also cookieless): `cv_downloaded`, `contact_clicked` {`method`: email|linkedin} (from `data-track` attributes), `language_switched` {`from`, `to`}, `locale_suggestion` {`action`: shown|accepted|dismissed}, `consent_changed` {`analytics`}. Every event carries `locale`; events from anywhere but simecekjiri.cz carry `env: "local"` (filter those out in PostHog). The browser tests stub PostHog, so they never send anything.
- If the browser blocks site data (storage throws), PostHog still starts and counts the visit cookieless (memory only).
- The settings dialog ends with a short privacy notice (`privacyText` in `src/i18n`): the site's owner is the controller (name and e-mail filled in from `PROFILE` in `src/i18n/index.ts`), PostHog (EU cloud) processes the data for him, consent can be withdrawn via "cookie settings", requests go to the e-mail.
- Upgrading `posthog-js` (pinned in `package.json`): re-check the deep import paths in `src/scripts/posthog.ts` (`posthog-js/dist/...`), which are not a public API, and rerun `task e2e`.
- Not used: surveys, the toolbar and site apps (they need inline styles or scripts from PostHog, which the CSP blocks), feature flags (nothing to flag on a static page).

PostHog project settings (in the PostHog app, project "Settings"; cannot be done from code):

1. **Web analytics → Enable cookieless tracking**: on. Without it PostHog throws away every event of visitors who have not consented (with an ingestion warning).
2. **Session replay → Record user sessions**: on (the default for new projects).
3. **Heatmaps → Heatmap capture URLs**: the free plan collects heatmaps for up to 3 listed pages — choose "Only listed URLs" and add `https://simecekjiri.cz/` and `https://simecekjiri.cz/en/`. The in-app heatmap viewer then uses a screenshot of the page; its iframe mode would need `frame-ancestors https://eu.posthog.com` in the CSP, which is deliberately not allowed.

## Common tasks

With [Task](https://taskfile.dev) (`brew install go-task`) and Docker, no Node needed on the host. `task` lists everything:

| Command | What it does |
| --- | --- |
| `task dev` / `task stop` / `task logs` | dev server with hot reload at http://localhost:4321 |
| `task check` | type-check |
| `task build` | type-check and build into `dist/` |
| `task test` | build, then unit tests (`src/**/*.test.ts`, Node's test runner) and checks of the built pages (`scripts/verify-dist.mjs`): SEO tags, no inline code the CSP would block, no broken local links, no phone number in the CV |
| `task ci` | what GitHub Actions runs: `test` plus a smoke test of the production image (incl. the language rule for `/`) |
| `task e2e` | browser tests (`e2e/`, Playwright) against the production image; see below (`PUBLIC_POSTHOG_KEY= task e2e`: a build without analytics) |
| `task e2e:screenshots` | screenshots of both languages at 320–1280 px into `e2e/screenshots/` |
| `task prod` | build and run the production image at http://localhost:8080 |
| `task cf:preview` | serve `dist/` with Cloudflare's local runtime (Worker + assets) at http://localhost:8787 |
| `task reinstall` | after changing `package.json` |
| `task og` / `task images -- /path/photo.jpg` | regenerate the social image / portrait and favicons |

## Run locally

### With Docker (no Node needed)

```sh
docker compose up            # http://localhost:4321, hot reload on file changes
docker compose down          # stop
```

The source folder is bind-mounted; `node_modules` lives in a Docker volume. File watching uses polling inside Docker, so edits on macOS are picked up reliably. After changing `package.json`, run `docker compose down -v` and then `docker compose up --build`: the `node_modules` volume keeps the old packages until it is removed.

Run any npm command in the same container, e.g. `docker compose run --rm dev npm run build` or `docker compose run --rm dev npm run check`.

### With plain npm (Node 22.12+)

```sh
npm install
npm run dev                  # http://localhost:4321
npm run build                # type-check, then static site in dist/
npm run preview              # serve dist/ locally
npm run check                # type-check .astro/.ts files
npm test                     # unit tests + checks of dist/ (after a build)
```

The dev server serves `/` as Czech for everyone: the language rule for `/` runs only in the Worker and the Caddy image (`task cf:preview`, `task prod`).

## Browser tests (Playwright)

`e2e/` holds [Playwright](https://playwright.dev) tests. They run in the official Playwright Docker image (`PLAYWRIGHT_IMAGE` in `Taskfile.yml`, same version as `e2e/package.json`); Playwright is not a dependency of the site or of the production image, and `e2e/` is excluded from the type-check and the Docker build.

```sh
task e2e                               # build the production image, start it, run e2e/tests/*
task e2e -- --grep "suggestion"        # extra Playwright arguments after --
task e2e:screenshots                   # e2e/screenshots/*.png (git-ignored)
```

The tests run against the production image because it sends the real CSP and applies the language rule for `/`. They cover: the title bar stays one row and nothing scrolls sideways from 320 to 1280 px; name, tagline and the start of the intro are on the first screen at 360×740 and 390×844 (also with the suggestion panel); the language rule for `/`; the switcher cookie round trip; when the suggestion panel shows or not (browser language, time zone, cookie), its buttons, Escape, and that it moves up with `--consent-space`; the cookie bar and settings dialog, and what PostHog sends and stores before consent, after accepting and after withdrawing (PostHog's hosts are answered by the tests, nothing reaches the real project); every test fails on a CSP violation. `e2e/screenshots.spec.ts` only takes pictures (first screen + full page, both languages, 320/360/390/430/768/1280 px, plus the first screen with the cookie bar, and the English page with the panel with and without the bar). To run the tests against something else, set `BASE_URL` (e.g. `http://127.0.0.1:8787` for `wrangler dev`).

## Deployment (Cloudflare)

The site is served by Cloudflare Workers static assets (free plan) with a minimal Worker (`src/worker.ts`) that runs only for `/` (`run_worker_first: ["/"]`), so every other request is a plain static-asset hit. Cloudflare is connected to the GitHub repository and on every push to `main` runs `npm run build` and `npx wrangler deploy`. Only `main` is deployed: builds for other branches are switched off in the Cloudflare dashboard (Workers → simecekjiri-web → Settings → Build → Branch control), and there are no preview URLs (`preview_urls: false`). The site is served at https://simecekjiri.cz (`routes` in `wrangler.jsonc`); `www.simecekjiri.cz` is redirected to it by a Redirect Rule in the Cloudflare dashboard (Rules → Redirect Rules). Configuration:

- `wrangler.jsonc`: Worker name and entry (`src/worker.ts`), `dist/` as the assets folder, `404.html` for missing paths, `/en` → `/en/` redirects;
- `public/_headers`: security and cache headers (same as `docker/Caddyfile`; `npm test` checks that the CSP strings are identical); they apply to the Czech page the Worker passes through, too;
- `.env`: the PostHog key and host used by the build (see "Analytics");
- `public/_redirects`: `/cs` and `/cs/` → `/` (301);
- `.node-version`: Node version used by the Cloudflare build.

GitHub Actions (`.github/workflows/ci.yml`) only tests: type-check, build, `npm test`, a dry-run of the Cloudflare deploy and a smoke test of the Docker image.

## Production image (alternative to Cloudflare)

```sh
docker build -t simecekjiri-web .
docker run --rm -p 8080:8080 simecekjiri-web     # http://localhost:8080
```

The multi-stage `Dockerfile` builds the site with Node, writes `.br`/`.gz` copies of text files (`scripts/precompress.mjs`) and copies `dist/` into a Caddy image (`docker/Caddyfile`) that:

- listens on port 8080 as a non-root user, healthcheck at `/healthz`;
- serves Brotli/gzip (pre-compressed files, or on the fly with zstd/gzip);
- caches hashed files in `/_astro/` for a year (`immutable`), HTML with `max-age=0, must-revalidate`, other files (PDF, images) for a day;
- sends security headers (CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS);
- serves `404.html` with status 404 for unknown paths;
- picks the language of `/` with the same rule as the Worker and redirects `/cs/` → `/`.

TLS is expected to be handled by whatever runs in front of the container.

## Where to change things

| What | Where |
| --- | --- |
| Czech copy, page title, meta description | `src/i18n/cs.ts` (same keys as `en.ts`; the build fails if a key is missing) |
| English copy | `src/i18n/en.ts` (defines the keys) |
| Language rule for `/`, suggestion panel conditions | `src/i18n/resolve.ts` (+ matchers in `docker/Caddyfile`) |
| Analytics key/host, PostHog options, cookie bar | `.env`, `src/scripts/posthog.ts`, `src/scripts/consent.ts`, `src/components/Consent.astro` |
| Email, LinkedIn, CV file path, location | `PROFILE` in `src/i18n/index.ts` |
| Shell commands (`$ whoami`, …) and page layout | `src/components/CvPage.astro` |
| Colours and font | `@theme` in `src/styles/global.css` |
| Head tags, Open Graph, JSON-LD `Person` | `src/layouts/Base.astro` |
| 404 page | `src/pages/404.astro` |
| **Domain** (canonical, hreflang, OG, sitemap, robots) | `SITE` in `astro.config.mjs` (the only place) |

### Replace the CV PDF

The PDF is built from `cv/cv.json` (text), `cv/portrait-cutout.png` and `cv/build_cv.py` (design). Edit the JSON and run `task cv`: it writes `public/jiri-simecek-cv.pdf` and prints the page count (keep it at 2). It runs on the host, not in Docker, because it needs Chrome and the macOS "Avenir Next" font. To use a different file name, also change `cvPath` in `src/i18n/index.ts`.

### Replace the photo

The page uses `src/assets/portrait.jpg`, a square crop of the original photo; Astro generates AVIF, WebP and JPEG in 1x/2x at build time. To use a new photo (the original file is only read, never modified):

```sh
npm run images -- "/path/to/photo.jpg"
# or in Docker (mount the folder with the photo):
docker compose run --rm -v "/path/to/folder":/photos:ro dev npm run images -- "/photos/photo.jpg"
```

This crops a full-width square 10 % from the top, saves a 1008 px master to `src/assets/portrait.jpg` and re-renders the favicon PNG/ICO files from `public/favicon.svg`. Then regenerate the social image (below).

### Social preview image (`public/og.png`, 1200×630)

Rendered from the HTML template `scripts/og/og.html` with headless Chromium:

```sh
docker run --rm -v "$PWD":/app -v /app/node_modules -w /app \
  mcr.microsoft.com/playwright:v1.66.0-noble \
  sh -c "npm i --no-save --no-package-lock --no-audit --no-fund playwright@1.66.0 && node scripts/generate-og.mjs"
```
