# simecekjiri.cz

Personal CV website of Jiří Šimeček: a single static page in English (`/`) and Czech (`/cs/`), styled as a terminal window.

Stack: [Astro](https://astro.build) 7 (static output) · Tailwind CSS 4 (via `@tailwindcss/vite`) · self-hosted JetBrains Mono (Fontsource) · no client-side JavaScript. Production image: Caddy 2 (Alpine), non-root.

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
```

## Production image

```sh
docker build -t simecekjiri-web .
docker run --rm -p 8080:8080 simecekjiri-web     # http://localhost:8080
```

The multi-stage `Dockerfile` builds the site with Node, writes `.br`/`.gz` copies of text files (`scripts/precompress.mjs`) and copies `dist/` into a Caddy image (`docker/Caddyfile`) that:

- listens on port 8080 as a non-root user, healthcheck at `/healthz`;
- serves Brotli/gzip (pre-compressed files, or on the fly with zstd/gzip);
- caches hashed files in `/_astro/` for a year (`immutable`), HTML with `max-age=0, must-revalidate`, other files (PDF, images) for a day;
- sends security headers (CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS);
- serves `404.html` with status 404 for unknown paths.

TLS is expected to be handled by whatever runs in front of the container.

## Where to change things

| What | Where |
| --- | --- |
| English copy, page title, meta description | `src/i18n/en.ts` |
| Czech copy | `src/i18n/cs.ts` (same keys as `en.ts`; the build fails if a key is missing) |
| Email, LinkedIn, CV file path, location | `PROFILE` in `src/i18n/index.ts` |
| Shell commands (`$ whoami`, …) and page layout | `src/components/CvPage.astro` |
| Colours and font | `@theme` in `src/styles/global.css` |
| Head tags, Open Graph, JSON-LD `Person` | `src/layouts/Base.astro` |
| 404 page | `src/pages/404.astro` |
| **Domain** (canonical, hreflang, OG, sitemap, robots) | `SITE` in `astro.config.mjs` (the only place) |

### Replace the CV PDF

Copy the new PDF over `public/jiri-simecek-cv.pdf` (keep the file name), then rebuild. To use a different name, also change `cvPath` in `src/i18n/index.ts`.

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
