const sections = [
  ".card:not(.sticky-card)",
  ".form-section",
  ".journey-sheet",
  ".journey-secondary",
  ".student-dashboard > section:first-of-type",
  ".ec",
  ".game-metrics > *",
  ".gallery-item",
  ".location-map",
  ".map-directory > section > ul > li",
  ".opportunity-calendar",
  ".test-accounts",
  "[data-reveal-section]",
].join(", ");

export function revealOnScroll(container) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion.matches || !("IntersectionObserver" in window)) return;

  const reveal = (element, animate) => {
    observer.unobserve(element);
    element.removeAttribute("data-scroll-pending");
    if (animate) element.setAttribute("data-scroll-entered", "");
  };
  // Leave what the reader can already see alone, including on a deep link.
  const viewportHeight = document.documentElement.clientHeight;
  const pending = [...container.querySelectorAll(sections)].filter(element =>
    element.getBoundingClientRect().top >= viewportHeight
  );
  if (!pending.length) return;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) reveal(entry.target, true);
    }
  });
  for (const element of pending) {
    element.setAttribute("data-scroll-pending", "");
    observer.observe(element);
  }

  const onFocus = event => {
    // Keyboard focus should reveal the whole path to the focused control immediately.
    for (let element = event.target; element && element !== container; element = element.parentElement) {
      if (element.hasAttribute("data-scroll-pending")) reveal(element, false);
      element.removeAttribute("data-scroll-entered");
    }
  };
  const stop = () => {
    observer.disconnect();
    container.removeEventListener("focusin", onFocus);
    reduceMotion.removeEventListener("change", stop);
    for (const element of pending) {
      element.removeAttribute("data-scroll-pending");
      element.removeAttribute("data-scroll-entered");
    }
  };
  container.addEventListener("focusin", onFocus);
  reduceMotion.addEventListener("change", stop);
  return stop;
}
