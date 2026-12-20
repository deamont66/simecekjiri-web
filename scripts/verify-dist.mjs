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
for (const f of ["index.html", "cs/index.html", "404.html", "_headers", "robots.txt", "sitemap-index.xml", "og.png", "jiri-simecek-cv.pdf"]) {
  if (!(await exists(join(DIST, f)))) fail(`missing dist/${f}`);
}

// --- pages ---
const pages = { "/": "index.html", "/cs/": "cs/index.html", "/404": "404.html" };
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
  if (!/<html lang="(en|cs)"/.test(html)) fail(`${url}: missing <html lang>`);

  if (url !== "/404") {
    if (!html.includes(`<link rel="canonical" href="${SITE}${url}"`)) fail(`${url}: canonical should be ${SITE}${url}`);
    for (const lang of ["en", "cs", "x-default"]) {
      if (!html.includes(`hreflang="${lang}"`)) fail(`${url}: missing hreflang ${lang}`);
    }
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
