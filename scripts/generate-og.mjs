// Renders scripts/og/og.html to public/og.png (1200x630) with headless Chromium.
// Playwright is not a project dependency; run it in the official Playwright image:
//
//   docker run --rm -v "$PWD":/app -v /app/node_modules -w /app \
//     mcr.microsoft.com/playwright:v1.66.0-noble \
//     sh -c "npm i --no-save --no-package-lock --no-audit --no-fund playwright@1.66.0 && node scripts/generate-og.mjs"
import { chromium } from "playwright";

const template = new URL("og/og.html", import.meta.url).href;
const out = new URL("../public/og.png", import.meta.url).pathname;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(template, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out, type: "png" });
await browser.close();
console.log(`wrote ${out}`);
