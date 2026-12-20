// The Worker's answer for "/" (src/worker.ts), with a fake ASSETS binding. Run by `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.ts";

const env = { ASSETS: { fetch: async () => new Response("<html lang=\"cs\">", { status: 200 }) } };

test("English browser: 302 to /en/ with the query, no caching, security headers", async () => {
  const res = await worker.fetch(new Request("https://simecekjiri.cz/?ref=x", { headers: { "Accept-Language": "en-US,en" } }), env);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), "/en/?ref=x");
  assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  assert.equal(res.headers.get("Strict-Transport-Security"), "max-age=31536000");
  assert.equal(res.headers.get("X-Content-Type-Options"), "nosniff");
});

test("Czech browser: the Czech page from the assets, Vary added", async () => {
  const res = await worker.fetch(new Request("https://simecekjiri.cz/", { headers: { "Accept-Language": "cs" } }), env);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("Vary") ?? "", /Accept-Language/);
});

const get = (url: string, headers: Record<string, string>) => worker.fetch(new Request(url, { headers }), env);
const SECURITY = ["Strict-Transport-Security", "X-Content-Type-Options"];

test("/?lang=cs with an English browser: the Czech page itself, cookie set, not cached", async () => {
  const res = await get("https://simecekjiri.cz/?lang=cs", { "Accept-Language": "en-US,en", Cookie: "lang=en" });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Set-Cookie"), "lang=cs; Path=/; Max-Age=31536000; SameSite=Lax; Secure");
  assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  assert.match(res.headers.get("Vary") ?? "", /Accept-Language, Cookie/);
});

test("/?lang=en with a Czech browser: 302 to /en/ without the parameter, others kept (sorted, like Caddy), cookie set", async () => {
  const res = await get("https://simecekjiri.cz/?utm_source=x&lang=en&b=2", { "Accept-Language": "cs" });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), "/en/?b=2&utm_source=x");
  assert.equal(res.headers.get("Set-Cookie"), "lang=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure");
  assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  for (const h of SECURITY) assert.ok(res.headers.get(h), h);
});

test("/?lang=en over plain http (wrangler dev): cookie without Secure", async () => {
  const res = await get("http://localhost:8787/?lang=en", {});
  assert.equal(res.headers.get("Location"), "/en/");
  assert.equal(res.headers.get("Set-Cookie"), "lang=en; Path=/; Max-Age=31536000; SameSite=Lax");
});

test("invalid ?lang= is ignored: normal rule, query untouched, no cookie", async () => {
  const en = await get("https://simecekjiri.cz/?lang=de", { "Accept-Language": "en" });
  assert.equal(en.status, 302);
  assert.equal(en.headers.get("Location"), "/en/?lang=de");
  assert.equal(en.headers.get("Set-Cookie"), null);
  const cs = await get("https://simecekjiri.cz/?lang=de", { "Accept-Language": "cs" });
  assert.equal(cs.status, 200);
  assert.equal(cs.headers.get("Set-Cookie"), null);
});
