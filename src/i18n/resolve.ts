// Which language a visitor gets. Shared by the Cloudflare Worker (src/worker.ts,
// language of "/"), the browser scripts (src/scripts/locale*.ts) and the unit
// tests (resolve.test.ts, `npm test`). docker/Caddyfile repeats pickLocale() as
// request matchers; keep the two in sync.
// No imports with runtime code: the Worker and Node's test runner load this file
// directly.
import type { Locale } from "./index";

/** Cookie with the visitor's explicit language choice ("cs" or "en"). */
export const LANG_COOKIE = "lang";
export const LANG_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
/** Query parameter with an explicit choice, used by links to Czech ("/?lang=cs"). */
export const LANG_PARAM = "lang";

/** Set-Cookie / document.cookie value that stores the choice for a year. */
export function langCookie(locale: Locale, secure: boolean) {
  return `${LANG_COOKIE}=${locale}; Path=/; Max-Age=${LANG_COOKIE_MAX_AGE}; SameSite=Lax${secure ? "; Secure" : ""}`;
}

// Browser languages that mean "reads Czech": Slovak readers understand Czech
// far better than English on average, so they get Czech too.
const CZECH_READERS = ["cs", "sk"];
// Time zones of Czechia and Slovakia: a browser set to English there most
// likely belongs to someone who reads Czech. No geolocation needed.
const CZECH_TIME_ZONES = ["Europe/Prague", "Europe/Bratislava"];

function primarySubtag(tag: string) {
  return tag.trim().toLowerCase().split(/[-_;]/)[0] ?? "";
}

/** The `lang` cookie's value from a Cookie header / document.cookie, or null. */
export function cookieLocale(cookie: string | null | undefined): Locale | null {
  for (const part of (cookie ?? "").split(";")) {
    const [name, value] = part.split("=");
    if (name?.trim() !== LANG_COOKIE) continue;
    const v = value?.trim();
    if (v === "cs" || v === "en") return v;
  }
  return null;
}

/**
 * The `lang` query parameter's value ("?lang=cs" or "?lang=en"), or null. It
 * must be the only `lang` parameter (Caddy's {http.request.uri.query.lang}
 * joins repeated ones into "cs,en"); any other value is ignored.
 */
export function queryLocale(search: string | null | undefined): Locale | null {
  const values = new URLSearchParams(search ?? "").getAll(LANG_PARAM);
  const v = values.length === 1 ? values[0] : null;
  return v === "cs" || v === "en" ? v : null;
}

/**
 * Language of the page served at "/" (GET or HEAD of exactly "/"):
 *   1. the `lang` query parameter, if it is "cs" or "en" (a click on a language
 *      link; see below)
 *   2. otherwise the `lang` cookie (an earlier choice)
 *   3. no Accept-Language header (most crawlers): Czech, the canonical page at "/"
 *   4. the browser's FIRST language is Czech or Slovak: Czech
 *   5. anything else: English
 * Czech is served at "/" itself, English is a 302 to "/en/".
 *
 * `/?lang=` is how links switch TO Czech ("/?lang=cs"), so the switch works
 * without JavaScript and with cookies blocked: without it, an English browser
 * with no cookie would be sent straight back to /en/ by rule 5. A request with
 * a valid `lang` parameter also gets `Set-Cookie: lang=<code>` (1 year, Path=/,
 * SameSite=Lax, Secure on https) and `Cache-Control: private, no-store`:
 *   - `/?lang=cs` is answered with the Czech page directly (200), NOT with a
 *     redirect to "/": with cookies blocked, "/" would bounce an English
 *     browser to /en/ again. Its canonical link already points to "/".
 *   - `/?lang=en` is a 302 to "/en/" with the `lang` parameter removed and any
 *     other parameters kept (re-encoded with the keys sorted, as Caddy's
 *     `uri query -lang` does). Links to English point to /en/ directly; this is
 *     only for symmetry.
 * docker/Caddyfile implements the same rule.
 */
export function pickLocale(
  acceptLanguage: string | null | undefined,
  cookie: string | null | undefined,
  search?: string | null,
): Locale {
  const chosen = queryLocale(search) ?? cookieLocale(cookie);
  if (chosen) return chosen;
  const header = (acceptLanguage ?? "").trim();
  if (!header) return "cs";
  const first = primarySubtag(header.split(",")[0] ?? "");
  return CZECH_READERS.includes(first) ? "cs" : "en";
}

/**
 * Language the visitor probably reads, from the browser's language list (any
 * position) and time zone. Used to offer Czech to someone who got English.
 */
export function suggestLocale(languages: readonly string[], timeZone: string | undefined): Locale {
  if (languages.some((tag) => CZECH_READERS.includes(primarySubtag(tag)))) return "cs";
  if (timeZone && CZECH_TIME_ZONES.includes(timeZone)) return "cs";
  return "en";
}
