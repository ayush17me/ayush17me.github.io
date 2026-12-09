// Gentle entrance animations. Runs only when the <html> element has the
// "anim" class, which the inline script in <head> adds unless the visitor
// prefers reduced motion. If GSAP never loads, that script removes the class
// so nothing stays hidden.
(function () {
  const root = document.documentElement;
  if (!root.classList.contains("anim") || !window.gsap || !window.ScrollTrigger) {
    root.classList.remove("anim");
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  const ease = "power2.out";
  const header = gsap.utils.toArray(".masthead > *");
  const blocks = gsap.utils.toArray("main > section, footer");

  // Start positions (elements are already invisible via CSS).
  gsap.set(header, { y: 14 });
  gsap.set(blocks, { y: 18 });

  // 1. Header: photo, name, tagline, links rise in one after another.
  let headerDone = false;
  gsap.to(header, {
    autoAlpha: 1, y: 0, duration: 0.6, ease, stagger: 0.08,
    clearProps: "transform",
    onComplete: () => { headerDone = true; },
  });

  // 2. Sections fade up the first time they scroll into view.
  ScrollTrigger.batch(blocks, {
    // Start as soon as a section's top edge enters the screen, so the next
    // heading always shows at the bottom (the cue that there is more to scroll
    // to). Sections already on screen at load reveal straight away, and the
    // footer still triggers at the very bottom of the page.
    start: "top bottom",
    once: true,
    onEnter: (batch) => gsap.to(batch, {
      autoAlpha: 1, y: 0, duration: 0.6, ease, stagger: 0.1,
      delay: headerDone ? 0 : 0.3,
      clearProps: "transform",
    }),
  });

  // Web fonts change heights, so recalculate trigger points once they load.
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());

  // Search results already arrive one by one via CSS (.hit in style.css).
  // They change the page height, so recalculate trigger points (called from ask.js).
  window.onHits = () => ScrollTrigger.refresh();
})();
