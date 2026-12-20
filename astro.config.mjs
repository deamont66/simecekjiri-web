// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";

// Production URL. This is the only place the domain is set: canonical URLs,
// hreflang links, Open Graph URLs, JSON-LD, sitemap.xml and robots.txt all use it.
const SITE = "https://simecekjiri.cz";

export default defineConfig({
  site: SITE,
  output: "static",
  trailingSlash: "always",
  build: {
    format: "directory",
    // keep CSS in files (no inline <style>) so a strict Content-Security-Policy works
    inlineStylesheets: "never",
  },
  i18n: {
    // Czech at "/", English at "/en/" (a .cz domain: Czech is the expected default)
    locales: ["cs", "en"],
    defaultLocale: "cs",
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: "cs",
        locales: { cs: "cs", en: "en" },
      },
      filter: (page) => !page.includes("/404"),
    }),
  ],
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
    // keep small scripts in files too; the Content-Security-Policy blocks inline ones
    build: { assetsInlineLimit: 0 },
    server: {
      // Inside Docker on macOS, native file events from bind mounts are not always
      // delivered, so poll instead (only when running via docker compose).
      watch: process.env.DOCKER_DEV ? { usePolling: true, interval: 300 } : undefined,
    },
  },
});
