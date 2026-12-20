// Cloudflare Worker in front of the static assets in dist/. It runs only for
// "/" (`run_worker_first` in wrangler.jsonc); every other request is a plain
// static-asset hit that never reaches this code.
//
// "/" is the Czech page. Visitors whose browser asks for another language first
// get a 302 to /en/, unless they chose a language with the switcher (`lang`
// cookie, or `?lang=` on links to Czech: rules in src/i18n/resolve.ts). This is done here and not in the browser because crawlers render
// JavaScript with an English browser language: a client-side redirect would
// hide the Czech page from search engines. Same rule in docker/Caddyfile.
import { LANG_PARAM, langCookie, pickLocale, queryLocale } from "./i18n/resolve.ts";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

// The answer for "/" depends on these request headers, so caches must not mix them up.
const VARY = "Accept-Language, Cookie";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const isPage = (request.method === "GET" || request.method === "HEAD") && url.pathname === "/";
    if (!isPage) return env.ASSETS.fetch(request);

    // `/?lang=cs|en`: an explicit choice from a language link (rules in src/i18n/resolve.ts)
    const picked = queryLocale(url.search);
    const locale = pickLocale(request.headers.get("Accept-Language"), request.headers.get("Cookie"), url.search);
    if (locale === "en") {
      if (picked) {
        url.searchParams.delete(LANG_PARAM);
        url.searchParams.sort(); // same order as Caddy's `uri query -lang`
      }
      const headers = new Headers({
        Location: `/en/${url.search}`,
        "Cache-Control": "private, no-store",
        Vary: VARY,
        // a Worker response does not get public/_headers; same values as there
        "Strict-Transport-Security": "max-age=31536000",
        "X-Content-Type-Options": "nosniff",
      });
      if (picked) headers.set("Set-Cookie", langCookie(picked, url.protocol === "https:"));
      return new Response(null, { status: 302, headers });
    }

    const asset = await env.ASSETS.fetch(request);
    const response = new Response(asset.body, asset);
    response.headers.append("Vary", VARY);
    if (picked) {
      // served at /?lang=cs itself (no redirect: see pickLocale); not cached anywhere
      response.headers.set("Cache-Control", "private, no-store");
      response.headers.append("Set-Cookie", langCookie(picked, url.protocol === "https:"));
    }
    return response;
  },
};
