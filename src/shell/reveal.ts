/**
 * Scroll reveal for [data-reveal] elements: each gets class "in" once it is a quarter into view, and stays.
 * Under reduced motion everything shows at once. Without JS the CSS never hides anything.
 */
export function startReveal(root: Document, reducedMotion: boolean): () => void {
  const items = [...root.querySelectorAll<HTMLElement>("[data-reveal]")];
  if (reducedMotion || typeof IntersectionObserver === "undefined") {
    for (const el of items) el.classList.add("in");
    return () => {};
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { threshold: 0.25 });
  for (const el of items) io.observe(el);
  return () => io.disconnect();
}
