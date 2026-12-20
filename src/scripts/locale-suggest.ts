// "This page is also in Czech" panel: a small, non-modal card (a strip at the
// bottom on phones) for visitors who probably read the other language but got
// this one, and have not chosen a language yet (no `lang` cookie). In practice
// it shows on /en/ to English browsers that also list Czech/Slovak or run in
// the Czech/Slovak time zone; Czech browsers already get "/" (src/worker.ts).
//
// The markup and copy come from a <template data-locale-suggest="<code>"> in
// src/components/CvPage.astro (strings in src/i18n). Its buttons:
//   switch  link to the other language; src/scripts/locale.ts stores the cookie
//   stay    stores this page's language and closes; Escape does the same
// Focus is never moved into the panel; its text is announced politely.
//
// Cookie bar (src/scripts/consent.ts): the panel goes right BEFORE `[data-consent-bar]` when
// that exists, otherwise at the end of <body> (a bar appended to <body> later
// lands after it too), so reading and tab order = visual order. The cookie bar
// script publishes `--consent-space` on <html> (px from the viewport bottom to
// the top edge of the visible bar, 0px when hidden); global.css lifts the panel
// by that much (.locale-suggest).
// Analytics: `locale_suggestion` {action: shown|accepted|dismissed} via track().
import { cookieLocale, suggestLocale } from "../i18n/resolve";
import { rememberLocale } from "./locale";
import { track } from "./track";

function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

function show(template: HTMLTemplateElement, pageLocale: string) {
  const panel = template.content.firstElementChild?.cloneNode(true);
  if (!(panel instanceof HTMLElement)) return;
  const text = panel.querySelector<HTMLElement>("[data-locale-suggest-text]");
  const message = text?.textContent ?? "";
  // Empty while inserted, filled a moment later: screen readers announce a
  // live region's change, not its initial content.
  if (text) text.textContent = "";

  const consentBar = document.querySelector("[data-consent-bar]");
  if (consentBar) consentBar.before(panel);
  else document.body.append(panel);
  document.documentElement.toggleAttribute("data-locale-suggest", true);

  setTimeout(() => {
    if (text) text.textContent = message;
  }, 150);
  // two frames: let the "out" state paint first so the slide-in transition runs
  requestAnimationFrame(() => requestAnimationFrame(() => (panel.dataset.state = "in")));

  track("locale_suggestion", { action: "shown" });
  panel
    .querySelector("a[data-lang-switch]")
    ?.addEventListener("click", () => track("locale_suggestion", { action: "accepted" }));

  const controller = new AbortController();
  const close = () => {
    controller.abort();
    rememberLocale(pageLocale);
    track("locale_suggestion", { action: "dismissed" });
    document.documentElement.removeAttribute("data-locale-suggest");
    const hadFocus = panel.contains(document.activeElement);
    panel.dataset.state = "out";
    const remove = () => {
      if (!panel.isConnected) return;
      panel.remove();
      if (!hadFocus) return;
      // Continue where a keyboard user would go next: the cookie bar if one is
      // showing, otherwise the main content.
      const next = document.querySelector<HTMLElement>(
        "[data-consent-bar]:not([hidden]) :is(a[href], button)",
      );
      const main = document.getElementById("main");
      if (next) next.focus({ preventScroll: true });
      else if (main) {
        if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
        main.focus({ preventScroll: true });
      }
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) remove();
    else {
      panel.addEventListener("transitionend", (e) => e.target === panel && remove());
      setTimeout(remove, 400);
    }
  };

  panel
    .querySelector("[data-locale-keep]")
    ?.addEventListener("click", close, { signal: controller.signal });
  document.addEventListener(
    "keydown",
    (event) => {
      // an Escape that belongs to an open dialog (cookie settings) is not ours
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog[open]")) {
        close();
      }
    },
    { signal: controller.signal },
  );
}

const pageLocale = document.documentElement.lang;
if (!cookieLocale(document.cookie)) {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  const suggested = suggestLocale(languages, browserTimeZone());
  const template = document.querySelector<HTMLTemplateElement>(
    `template[data-locale-suggest="${suggested}"]`,
  );
  if (suggested !== pageLocale && template) show(template, pageLocale);
}
