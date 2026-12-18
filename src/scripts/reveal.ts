// Reveals [data-reveal] elements once, as they scroll into view.
// Only elements below the first screen are hidden, so nothing already painted
// flickers. Styles are in src/styles/global.css.
const STAGGER_MS = 70;

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry, i) => {
          const el = entry.target as HTMLElement;
          el.style.setProperty("--reveal-delay", `${i * STAGGER_MS}ms`);
          el.dataset.state = "show";
          observer.unobserve(el);
        });
    },
    // The large top margin also reveals anything skipped by a jump to #contact.
    { rootMargin: "100000px 0px -40px 0px" },
  );

  for (const el of document.querySelectorAll<HTMLElement>("[data-reveal]")) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.style.setProperty("--chars", String(el.textContent.length));
    el.dataset.state = "wait";
    observer.observe(el);
  }
}
