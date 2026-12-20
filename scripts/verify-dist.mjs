// Checks the built site in dist/ (run after `npm run build`): pages exist,
// SEO tags are in place, nothing would be blocked by the strict CSP, every
// local link and asset resolves, and the shipped CV has no phone number.
import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const DIST = new URL("../dist/", import.meta.url).pathname;
const SITE = "https://simecekjiri.cz";
const errors = [];
const fail = (msg) => errors.push(msg);

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

// --- required files ---
for (const f of ["index.html", "en/index.html", "404.html", "_headers", "_redirects", "robots.txt", "sitemap-index.xml", "og.png", "jiri-simecek-cv.pdf"]) {
  if (!(await exists(join(DIST, f)))) fail(`missing dist/${f}`);
}

// --- pages (Czech at "/", English at "/en/") ---
const pages = { "/": "index.html", "/en/": "en/index.html", "/404": "404.html" };
const pageLang = { "/": "cs", "/en/": "en", "/404": "cs" };
for (const [url, file] of Object.entries(pages)) {
  const path = join(DIST, file);
  if (!(await exists(path))) continue;
  const html = await readFile(path, "utf8");

  // strict CSP: no inline scripts (JSON-LD is data, allowed), no inline styles
  for (const m of html.matchAll(/<script\b([^>]*)>/g)) {
    const attrs = m[1];
    if (!/\bsrc=/.test(attrs) && !/type="application\/ld\+json"/.test(attrs)) fail(`${url}: inline <script> would be blocked by the CSP`);
  }
  if (/<style\b/.test(html)) fail(`${url}: inline <style> would be blocked by the CSP`);
  if (/\sstyle="/.test(html)) fail(`${url}: style="" attribute would be blocked by the CSP`);
  if (/\son[a-z]+="/.test(html)) fail(`${url}: inline event handler would be blocked by the CSP`);

  if (!/<title>[^<]+<\/title>/.test(html)) fail(`${url}: missing <title>`);
  if (!html.includes(`<html lang="${pageLang[url]}"`)) fail(`${url}: <html lang> should be "${pageLang[url]}"`);

  if (url !== "/404") {
    if (!html.includes(`<link rel="canonical" href="${SITE}${url}"`)) fail(`${url}: canonical should be ${SITE}${url}`);
    const alternates = { cs: `${SITE}/`, en: `${SITE}/en/`, "x-default": `${SITE}/` };
    for (const [lang, href] of Object.entries(alternates)) {
      if (!html.includes(`<link rel="alternate" hreflang="${lang}" href="${href}"`)) fail(`${url}: hreflang ${lang} should point to ${href}`);
    }
    // the "switch to the other language" panel ships as an inert <template>
    if (!/<template data-locale-suggest="(cs|en)">/.test(html)) fail(`${url}: missing language suggestion template`);
    if (!/<meta name="description" content="[^"]{50,}"/.test(html)) fail(`${url}: missing or short meta description`);
    if (!html.includes('property="og:image"')) fail(`${url}: missing og:image`);
    const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    if (!ld) fail(`${url}: missing JSON-LD`);
    else {
      try {
        JSON.parse(ld[1]);
      } catch {
        fail(`${url}: JSON-LD is not valid JSON`);
      }
    }
    if (/\+420|\b\d{3} \d{3} \d{3}\b/.test(html.replace(/<[^>]+>/g, " "))) fail(`${url}: looks like it contains a phone number`);
  } else if (!/name="robots" content="noindex/.test(html)) fail("/404: should be noindex");

  // every local href/src/srcset must exist in dist/
  const refs = new Set();
  for (const m of html.matchAll(/\s(?:href|src)="(\/[^"#?]*)/g)) refs.add(m[1]);
  for (const m of html.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const part of m[1].split(",")) refs.add(part.trim().split(/\s+/)[0]);
  }
  for (const ref of refs) {
    if (!ref.startsWith("/")) continue;
    const target = ref.endsWith("/") ? join(DIST, ref, "index.html") : join(DIST, ref);
    if (!(await exists(target))) fail(`${url}: broken local link or asset ${ref}`);
  }
}

// --- the old Czech URL redirects to "/" on Cloudflare (docker/Caddyfile does the same) ---
if (await exists(join(DIST, "_redirects"))) {
  const redirects = await readFile(join(DIST, "_redirects"), "utf8");
  for (const from of ["/cs", "/cs/"]) {
    if (!new RegExp(`^${from}\\s+/\\s+301\\s*$`, "m").test(redirects)) fail(`_redirects: ${from} should redirect to / with 301`);
  }
}

// --- one Content-Security-Policy: Cloudflare (_headers) and the Docker image (Caddyfile) ---
{
  const headers = await readFile(join(DIST, "_headers"), "utf8").catch(() => "");
  const caddy = await readFile(new URL("../docker/Caddyfile", import.meta.url), "utf8");
  const fromHeaders = headers.match(/^\s*Content-Security-Policy:\s*(.+?)\s*$/m)?.[1];
  const fromCaddy = caddy.match(/^\s*Content-Security-Policy\s+"(.+)"\s*$/m)?.[1];
  if (!fromHeaders || !fromCaddy) fail("Content-Security-Policy not found in _headers or docker/Caddyfile");
  else if (fromHeaders !== fromCaddy) fail(`CSP differs:\n  _headers:  ${fromHeaders}\n  Caddyfile: ${fromCaddy}`);
}

// --- analytics: on with a PostHog key, completely absent without one ---
// The key comes from the build environment, else from the committed .env (what Vite does).
async function posthogKey() {
  if (process.env.PUBLIC_POSTHOG_KEY !== undefined) return process.env.PUBLIC_POSTHOG_KEY.trim();
  const env = await readFile(new URL("../.env", import.meta.url), "utf8").catch(() => "");
  return env.match(/^PUBLIC_POSTHOG_KEY=(.*)$/m)?.[1].trim() ?? "";
}
const POSTHOG_CODE = "__PosthogExtensions__"; // a marker that is in every PostHog bundle
const INITIAL_JS_BUDGET = 16 * 1024; // bytes, uncompressed: the site's own scripts only

/** JS files a page loads up front: its <script src> plus their static imports (not import()). */
async function initialScripts(html) {
  const seen = new Set();
  const queue = [...html.matchAll(/<script\b[^>]*\bsrc="\/(_astro\/[^"]+\.js)"/g)].map((m) => m[1]);
  while (queue.length) {
    const file = queue.shift();
    if (seen.has(file)) continue;
    seen.add(file);
    const js = await readFile(join(DIST, file), "utf8").catch(() => "");
    for (const m of js.matchAll(/(?:\bfrom|\bimport)\s*"\.\/([^"]+\.js)"/g)) queue.push(`_astro/${m[1]}`);
  }
  return [...seen];
}
{
  const key = await posthogKey();
  const astroFiles = await readdir(join(DIST, "_astro")).catch(() => []);
  let posthogChunk = false;
  for (const f of astroFiles.filter((f) => f.endsWith(".js"))) {
    if ((await readFile(join(DIST, "_astro", f), "utf8")).includes(POSTHOG_CODE)) posthogChunk = true;
  }
  for (const [url, file] of Object.entries(pages)) {
    const html = await readFile(join(DIST, file), "utf8").catch(() => "");
    const scripts = await initialScripts(html);
    let size = 0;
    for (const f of scripts) {
      const js = await readFile(join(DIST, f), "utf8");
      size += Buffer.byteLength(js);
      if (js.includes(POSTHOG_CODE)) fail(`${url}: PostHog is in the initial JavaScript (${f}); it must be loaded lazily`);
    }
    if (size > INITIAL_JS_BUDGET) fail(`${url}: initial JavaScript is ${size} B, budget ${INITIAL_JS_BUDGET} B`);

    const hasBar = html.includes("<template data-consent-template>");
    const hasDialog = html.includes("<template data-consent-dialog-template>");
    const hasLink = html.includes("data-cookie-settings");
    const isCvPage = url !== "/404";
    if (key && isCvPage) {
      if (!hasBar || !hasDialog) fail(`${url}: cookie bar / settings templates missing (PUBLIC_POSTHOG_KEY is set)`);
      if (!hasLink) fail(`${url}: footer cookie settings link missing`);
      for (const action of ["reject", "accept", "settings"]) {
        if (!html.includes(`data-consent-action="${action}"`)) fail(`${url}: cookie bar has no "${action}" button`);
      }
    } else if (hasBar || hasDialog || hasLink) {
      fail(`${url}: cookie bar markup present ${key ? "on a page without analytics" : "although PUBLIC_POSTHOG_KEY is empty"}`);
    }
  }
  if (key && !posthogChunk) fail("PUBLIC_POSTHOG_KEY is set but no PostHog chunk was built");
  if (!key && posthogChunk) fail("PUBLIC_POSTHOG_KEY is empty but PostHog chunks were built into dist/_astro");
  console.log(`verify-dist: analytics ${key ? "on" : "off (no PUBLIC_POSTHOG_KEY)"}`);
}

// --- the CV shipped on the site must not contain the phone number ---
if (await exists(join(DIST, "jiri-simecek-cv.pdf"))) {
  const pdf = (await readFile(join(DIST, "jiri-simecek-cv.pdf"))).toString("latin1");
  if (pdf.includes("+420") || pdf.includes("tel:")) fail("jiri-simecek-cv.pdf contains a phone number");
}

// --- no stray files that should not be public ---
async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}
for await (const f of walk(DIST)) {
  if (/\.(map|env|DS_Store)$/.test(f) || f.endsWith("/.DS_Store")) fail(`unexpected file in dist: ${f.slice(DIST.length)}`);
}

if (errors.length) {
  console.error(`verify-dist: ${errors.length} problem(s)\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log("verify-dist: all checks passed");
