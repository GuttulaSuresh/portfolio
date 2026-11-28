/** The laser line: a fixed hairline that fills as you scroll. Reduced motion draws it full at load. */
export function mountSignalLine(el: HTMLElement, reducedMotion: boolean): () => void {
  if (reducedMotion) { el.style.setProperty("--progress", "1"); return () => {}; }
  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    el.style.setProperty("--progress", String(max > 0 ? Math.min(1, window.scrollY / max) : 1));
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  update();
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}
