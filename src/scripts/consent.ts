// Cookie consent: a bar at the bottom of the screen and a settings dialog.
// Only rendered when analytics is configured (src/components/Consent.astro).
//
// Categories
//   necessary  always on   the `lang` cookie (src/scripts/locale.ts) and this consent record
//   analytics  opt-in      PostHog with cookies and session recording (src/scripts/posthog.ts).
//                          Without consent PostHog still counts visits, cookieless.
//
// Record: localStorage["consent"] = { version, timestamp, analytics }. A missing,
// unreadable, expired (CONSENT_MAX_AGE_DAYS) or other-version record means "not
// decided yet": the bar shows. Bump CONSENT_VERSION when the categories or what
// they mean change, so everyone is asked again. When storage is blocked the
// decision lives in memory for the current page view.
//
// API
//   initConsent()           put the bar and dialog into the page, show the bar when undecided
//   getConsent()            { analytics, decided, timestamp }
//   setConsent({analytics}) store a decision, hide the bar, notify listeners
//   onConsentChange(cb)     cb(consent) after every decision; returns unsubscribe
//   openConsentSettings()   open the dialog (also any click on [data-cookie-settings])
//
// Markup and copy: <template data-consent-template> / <template data-consent-dialog-template>
// in Consent.astro (strings in src/i18n), so a visitor without JavaScript sees no dead bar.
//
// Layout hook for other bottom overlays (the language suggestion panel, global.css):
// `--consent-space` on <html> = px from the viewport bottom to the top edge of the
// visible bar, 0px when it is hidden.

export const CONSENT_STORAGE_KEY = "consent";
export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE_DAYS = 365;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface Consent {
  analytics: boolean;
  decided: boolean;
  timestamp: string | null;
}

interface StoredConsent {
  version: number;
  timestamp: string;
  analytics: boolean;
}

type Listener = (consent: Consent) => void;
const listeners = new Set<Listener>();

let memoryRecord: string | null = null;

interface Ui {
  bar: HTMLElement;
  dialog: HTMLDialogElement;
  checkbox: HTMLInputElement;
  opener: HTMLElement | null;
  updateSpace: () => void;
}
let ui: Ui | null = null;

function readRecord(): StoredConsent | null {
  let raw = memoryRecord;
  try {
    raw = localStorage.getItem(CONSENT_STORAGE_KEY) ?? memoryRecord;
  } catch {
    // storage blocked: the in-memory value
  }
  if (!raw) return null;
  try {
    const record = JSON.parse(raw) as Partial<StoredConsent>;
    const age = Date.now() - Date.parse(String(record.timestamp));
    if (record.version !== CONSENT_VERSION || !(age >= 0 && age < CONSENT_MAX_AGE_DAYS * DAY_MS)) return null;
    return { version: record.version, timestamp: String(record.timestamp), analytics: record.analytics === true };
  } catch {
    return null;
  }
}

function writeRecord(record: StoredConsent) {
  const raw = JSON.stringify(record);
  memoryRecord = raw;
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, raw);
  } catch {
    // storage blocked: the decision lasts for this page view
  }
}

export function getConsent(): Consent {
  const record = readRecord();
  return { analytics: record?.analytics === true, decided: record !== null, timestamp: record?.timestamp ?? null };
}

export function onConsentChange(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setConsent({ analytics }: { analytics: boolean }) {
  writeRecord({ version: CONSENT_VERSION, timestamp: new Date().toISOString(), analytics });
  const consent = getConsent();
  if (ui) {
    const hadFocus = ui.bar.contains(document.activeElement);
    ui.bar.hidden = true;
    ui.updateSpace();
    ui.checkbox.checked = consent.analytics;
    // hiding the bar would drop keyboard focus onto <body>
    if (hadFocus) focusAfterBar();
  }
  for (const listener of listeners) {
    try {
      listener(consent);
    } catch (error) {
      console.error(error);
    }
  }
}

/**
 * Where a keyboard user continues once the bar is gone: the language
 * suggestion panel if it shows (it sits right above the bar), otherwise the
 * main content. Same idea as src/scripts/locale-suggest.ts.
 */
function focusAfterBar() {
  const panel = document.querySelector<HTMLElement>("section.locale-suggest :is(a[href], button)");
  const main = document.getElementById("main");
  if (panel) panel.focus({ preventScroll: true });
  else if (main) {
    if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
    main.focus({ preventScroll: true });
  }
}

export function openConsentSettings() {
  if (!ui) initConsent();
  if (!ui || ui.dialog.open) return;
  ui.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  ui.checkbox.checked = getConsent().analytics;
  ui.dialog.showModal();
  ui.checkbox.focus();
}

function fromTemplate(selector: string) {
  const template = document.querySelector<HTMLTemplateElement>(selector);
  const element = template?.content.firstElementChild?.cloneNode(true);
  return element instanceof HTMLElement ? element : null;
}

/**
 * Publishes the room the visible bar takes at the bottom of the viewport. Layout
 * values only (offsetHeight + computed `bottom`), so the slide-in transform does
 * not count. Returns the update function.
 */
function trackBarSpace(bar: HTMLElement) {
  const root = document.documentElement;
  const update = () => {
    const space = bar.hidden ? 0 : bar.offsetHeight + (Number.parseFloat(getComputedStyle(bar).bottom) || 0);
    root.style.setProperty("--consent-space", `${Math.ceil(space)}px`);
  };
  new ResizeObserver(update).observe(bar);
  addEventListener("resize", update, { passive: true });
  return update;
}

function handleAction(action: string | undefined) {
  if (!ui) return;
  switch (action) {
    case "accept":
      setConsent({ analytics: true });
      ui.dialog.close();
      break;
    case "reject":
      setConsent({ analytics: false });
      ui.dialog.close();
      break;
    case "save":
      setConsent({ analytics: ui.checkbox.checked });
      ui.dialog.close();
      break;
    case "settings":
      openConsentSettings();
      break;
    case "close":
      ui.dialog.close();
      break;
  }
}

/** Puts the consent UI into the page once and shows the bar if there is no valid decision. */
export function initConsent() {
  if (ui) return;
  const bar = fromTemplate("template[data-consent-template]");
  const dialog = fromTemplate("template[data-consent-dialog-template]");
  const checkbox = dialog?.querySelector<HTMLInputElement>('input[name="analytics"]');
  if (!bar || !(dialog instanceof HTMLDialogElement) || !checkbox) return;

  bar.hidden = getConsent().decided;
  // At the very end of <body>: the language suggestion panel goes right before
  // it, so reading/tab order follows the visual order (panel above the bar).
  document.body.append(bar, dialog);
  ui = { bar, dialog, checkbox, opener: null, updateSpace: trackBarSpace(bar) };
  // now, before anything stacks above the bar (no first-frame jump)
  ui.updateSpace();
  if (!bar.hidden) requestAnimationFrame(() => requestAnimationFrame(() => (bar.dataset.state = "in")));

  const onClick = (event: Event) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-consent-action]") : null;
    if (button) handleAction(button.dataset.consentAction);
  };
  bar.addEventListener("click", onClick);
  dialog.addEventListener("click", onClick);

  // A click on the backdrop closes the dialog; only when the press started
  // there too, so selecting text inside and releasing outside does not.
  let pressedBackdrop = false;
  dialog.addEventListener("pointerdown", (event) => (pressedBackdrop = event.target === dialog));
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog && pressedBackdrop) dialog.close();
    pressedBackdrop = false;
  });
  dialog.addEventListener("close", () => {
    if (!ui) return;
    const opener = ui.opener;
    ui.opener = null;
    // the opener may be the bar's Settings button, hidden by the decision just made
    if (opener?.isConnected && !ui.bar.contains(opener)) opener.focus({ preventScroll: true });
    else if (!ui.bar.hidden) ui.bar.querySelector<HTMLElement>('[data-consent-action="settings"]')?.focus({ preventScroll: true });
    else focusAfterBar();
  });

  for (const footer of document.querySelectorAll<HTMLElement>("[data-consent-footer]")) footer.hidden = false;
  document.addEventListener("click", (event) => {
    const trigger = event.target instanceof Element ? event.target.closest("[data-cookie-settings]") : null;
    if (!trigger) return;
    event.preventDefault();
    openConsentSettings();
  });
}
