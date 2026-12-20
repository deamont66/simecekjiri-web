// Language choice. The switcher links (`a[data-lang-switch]`, also the one in
// the suggestion panel) are plain links, so switching works without JS. With JS:
//   - a click (also middle click / Ctrl+click into a new tab) stores the choice
//     in the `lang` cookie. Without it, a visitor with an English browser who
//     clicks "CZ" would be sent straight back to /en/ by the rule for "/"
//     (src/worker.ts, docker/Caddyfile).
//   - right before following the link, it gets the current section's hash
//     (#experience, ...), so the other language opens where the reader was.
//     Section ids are the same in both languages. (In practice this matters for
//     the suggestion panel, which stays on screen; the title bar is at the top.)
// The cookie is a preference set by the visitor's own action, so it needs no
// consent. It is never written automatically.
import { LANG_PARAM, langCookie, queryLocale } from "../i18n/resolve";
import { track } from "./track";

export function rememberLocale(code: string | undefined) {
  if (code !== "cs" && code !== "en") return;
  document.cookie = langCookie(code, location.protocol === "https:");
}

// Links to Czech are "/?lang=cs" (the server reads the choice from the URL when
// there is no JavaScript or cookies are blocked). Once here, tidy the address
// bar back to "/" (other parameters and the #section kept), so the parameter
// does not end up in bookmarks or shared links.
if (queryLocale(location.search) === document.documentElement.lang) {
  const url = new URL(location.href);
  url.searchParams.delete(LANG_PARAM);
  history.replaceState(history.state, "", url.pathname + url.search + url.hash);
}

function switchLink(event: Event) {
  return event.target instanceof Element
    ? event.target.closest<HTMLAnchorElement>("a[data-lang-switch]")
    : null;
}

/** Id of the section the reader is in ("" while still in the first one). */
function currentSection() {
  // the reader's eye: a quarter down the screen
  const line = innerHeight / 4;
  const sections = [...document.querySelectorAll<HTMLElement>("main section[id]")];
  let id = "";
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= line) id = section.id;
  }
  return id === sections[0]?.id ? "" : id;
}

function addHash(event: Event) {
  const link = switchLink(event);
  if (!link) return;
  const url = new URL(link.href);
  const id = currentSection();
  url.hash = id ? `#${id}` : "";
  link.href = url.href;
}

// Before the browser reads the href: on press (also covers the context menu's
// "open in new tab"), on keyboard focus, and on the click itself.
document.addEventListener("pointerdown", addHash, true);
document.addEventListener("focusin", addHash);

document.addEventListener("click", (event) => {
  const link = switchLink(event);
  if (!link || event.button !== 0) return;
  addHash(event);
  switched(link);
});
document.addEventListener("auxclick", (event) => {
  const link = switchLink(event);
  if (link && event.button === 1) switched(link);
});

function switched(link: HTMLAnchorElement) {
  const from = document.documentElement.lang;
  const to = link.dataset.langSwitch;
  rememberLocale(to);
  // the current language's own link (aria-current) is not a switch
  if (to && to !== from) track("language_switched", { from, to });
}
