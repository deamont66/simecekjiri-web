// Unit tests for the language rules: `npm test` (Node's built-in test runner,
// which runs TypeScript directly).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cookieLocale, langCookie, pickLocale, queryLocale, suggestLocale } from "./resolve.ts";

test("pickLocale: explicit cookie wins over the browser language", () => {
  assert.equal(pickLocale("en-US,en;q=0.9", "lang=cs"), "cs");
  assert.equal(pickLocale("cs-CZ,cs;q=0.9", "lang=en"), "en");
  assert.equal(pickLocale(null, "theme=dark; lang=en; x=1"), "en");
});

test("pickLocale: no Accept-Language (crawlers) gets Czech", () => {
  assert.equal(pickLocale(null, null), "cs");
  assert.equal(pickLocale("", ""), "cs");
  assert.equal(pickLocale("   ", undefined), "cs");
});

test("pickLocale: first browser language decides", () => {
  assert.equal(pickLocale("cs", null), "cs");
  assert.equal(pickLocale("cs-CZ,cs;q=0.9,en;q=0.8", null), "cs");
  assert.equal(pickLocale("CS-cz", null), "cs");
  assert.equal(pickLocale("sk-SK,sk;q=0.9", null), "cs");
  assert.equal(pickLocale("cs;q=0.9,en;q=0.8", null), "cs");
  assert.equal(pickLocale("en-US,en;q=0.9", null), "en");
  assert.equal(pickLocale("en-US,cs;q=0.9", null), "en");
  assert.equal(pickLocale("de-DE", null), "en");
  assert.equal(pickLocale("*", null), "en");
});

test("pickLocale: unknown or malformed cookie values are ignored", () => {
  assert.equal(pickLocale("en-US", "lang=de"), "en");
  assert.equal(pickLocale("cs", "lang="), "cs");
  assert.equal(pickLocale("en", "xlang=cs; language=cs"), "en");
  assert.equal(pickLocale("en", "lang = cs"), "cs");
});

test("cookieLocale reads only the lang cookie", () => {
  assert.equal(cookieLocale("a=1; lang=cs"), "cs");
  assert.equal(cookieLocale("lang=en"), "en");
  assert.equal(cookieLocale("mylang=en"), null);
  assert.equal(cookieLocale(""), null);
  assert.equal(cookieLocale(undefined), null);
});

test("suggestLocale: Czech or Slovak anywhere in the list", () => {
  assert.equal(suggestLocale(["en-US", "cs"], "America/New_York"), "cs");
  assert.equal(suggestLocale(["en-GB", "en", "sk-SK"], undefined), "cs");
  assert.equal(suggestLocale(["cs-CZ"], "UTC"), "cs");
});

test("suggestLocale: English browser in Czechia or Slovakia", () => {
  assert.equal(suggestLocale(["en-US"], "Europe/Prague"), "cs");
  assert.equal(suggestLocale(["en-US"], "Europe/Bratislava"), "cs");
});

test("suggestLocale: everyone else reads English", () => {
  assert.equal(suggestLocale(["en-US", "en"], "America/New_York"), "en");
  assert.equal(suggestLocale(["de-DE"], "Europe/Berlin"), "en");
  assert.equal(suggestLocale([], undefined), "en");
});

test("queryLocale: a single lang parameter, only cs or en", () => {
  assert.equal(queryLocale("?lang=cs"), "cs");
  assert.equal(queryLocale("lang=en&x=1"), "en");
  assert.equal(queryLocale("?x=1&lang=cs"), "cs");
  // repeated: ignored (Caddy sees "cs,en")
  assert.equal(queryLocale("?lang=cs&lang=en"), null);
  assert.equal(queryLocale("?lang=cs&lang=cs"), null);
  assert.equal(queryLocale("?lang=%63s"), "cs");
  assert.equal(queryLocale("?lang=de"), null);
  assert.equal(queryLocale("?lang=CS"), null);
  assert.equal(queryLocale("?lang="), null);
  assert.equal(queryLocale(""), null);
  assert.equal(queryLocale(null), null);
});

test("pickLocale: ?lang= beats the cookie and the browser language", () => {
  assert.equal(pickLocale("en-US,en", null, "?lang=cs"), "cs");
  assert.equal(pickLocale("en-US,en", "lang=en", "?lang=cs"), "cs");
  assert.equal(pickLocale("cs-CZ,cs", "lang=cs", "?lang=en"), "en");
  // invalid value: the normal rule
  assert.equal(pickLocale("en-US,en", null, "?lang=de"), "en");
  assert.equal(pickLocale("en-US,en", "lang=cs", "?lang=xx"), "cs");
});

test("langCookie: one year, whole site, Secure only on https", () => {
  assert.equal(langCookie("cs", false), "lang=cs; Path=/; Max-Age=31536000; SameSite=Lax");
  assert.equal(langCookie("en", true), "lang=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure");
});
