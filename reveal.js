// Fade each section piece in the first time it comes onto the screen, then
// leave it visible for good. The fade itself is a CSS transition (style.css);
// this only adds the "in" class. Runs only when <html> has "reveal", which the
// inline script in <head> sets unless the visitor prefers reduced motion.
(function () {
  const root = document.documentElement;
  window.__reveal = true;
  if (!root.classList.contains("reveal")) return;

  const show = (entries, observer) => {
    entries
      .filter((e) => e.isIntersecting)
      .forEach((e, i) => {
        // Pieces that arrive together start a little apart.
        e.target.style.transitionDelay = i * 0.1 + "s";
        e.target.classList.add("in");
        observer.unobserve(e.target); // once only
      });
  };

  // Headings and the footer appear as soon as their top edge enters the screen,
  // so the next heading always peeks in as the cue to keep scrolling.
  const early = new IntersectionObserver(show);
  // (The search results list is left out: it starts empty and has its own animation.)
  // Everything else waits until it is 8% up from the bottom, so the fade is seen.
  const later = new IntersectionObserver(show, { rootMargin: "0px 0px -8% 0px" });

  // Anything already on the screen when the page opens shows right away, so a
  // short phone never has a blank gap at the bottom.
  let onScreen = 0;
  document.querySelectorAll("main > section > :not(.hits), body > footer").forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight) {
      el.style.transitionDelay = onScreen++ * 0.1 + "s";
      el.classList.add("in");
    } else {
      (el.tagName === "H2" || el.tagName === "FOOTER" ? early : later).observe(el);
    }
  });
})();
