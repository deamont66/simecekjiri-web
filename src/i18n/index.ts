import { en } from "./en";
import { cs } from "./cs";

export const LOCALES = ["en", "cs"] as const;
export type Locale = (typeof LOCALES)[number];

const strings = { en, cs };

export function t(locale: Locale) {
  return strings[locale];
}

/** Path of the home page for a locale ("/" or "/cs/"). */
export function homePath(locale: Locale) {
  return locale === "en" ? "/" : `/${locale}/`;
}

/** Shared, non-translated values. */
export const PROFILE = {
  name: "Jiří Šimeček",
  email: "me@simecekjiri.cz",
  linkedin: "https://www.linkedin.com/in/simecekjiri95/",
  linkedinLabel: "linkedin/simecekjiri95",
  // File in public/. Replace the PDF there, keeping this name, to update the CV.
  cvPath: "/jiri-simecek-cv.pdf",
  locality: "Mladá Boleslav",
  country: "CZ",
};
