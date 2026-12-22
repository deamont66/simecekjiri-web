import { en } from "./en";
import { cs } from "./cs";

// Czech first: it is the default language, served at "/".
export const LOCALES = ["cs", "en"] as const;
export type Locale = (typeof LOCALES)[number];

const strings = { en, cs };

export function t(locale: Locale) {
  return strings[locale];
}

/** Path of the home page for a locale ("/" or "/en/"). */
export function homePath(locale: Locale) {
  return locale === "cs" ? "/" : `/${locale}/`;
}

/**
 * Target of a link that switches to a locale: "/?lang=cs" for Czech, so the
 * server serves Czech even with JavaScript off or cookies blocked (rules in
 * src/i18n/resolve.ts); "/en/" for English, which is never redirected.
 */
export function switchPath(locale: Locale) {
  return locale === "cs" ? "/?lang=cs" : homePath(locale);
}

/** Shared, non-translated values. */
export const PROFILE = {
  name: "Jiří Šimeček",
  email: "me@simecekjiri.cz",
  linkedin: "https://www.linkedin.com/in/simecekjiri95/",
  linkedinLabel: "linkedin/simecekjiri95",
  github: "https://github.com/deamont66",
  githubLabel: "github/deamont66",
  // File in public/. Replace the PDF there, keeping this name, to update the CV.
  cvPath: "/jiri-simecek-cv.pdf",
  locality: "Mladá Boleslav",
  country: "CZ",
};
