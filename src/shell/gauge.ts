/** Index of the last section whose top has crossed the line 40% down the viewport. */
export function activeLayer(sectionTops: number[], scrollY: number, viewportH: number): number {
  const line = scrollY + 0.4 * viewportH;
  let idx = 0;
  for (let i = 0; i < sectionTops.length; i++) if (sectionTops[i] <= line) idx = i;
  return idx;
}

/** Highlights the current layer in the (already prerendered) gauge nav. Returns a cleanup function. */
export function mountGauge(nav: HTMLElement, sections: HTMLElement[]): () => void {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>("a")];
  let current = -1;
  let queued = false;

  const update = () => {
    queued = false;
    const tops = sections.map((s) => s.getBoundingClientRect().top + window.scrollY);
    const next = activeLayer(tops, window.scrollY, window.innerHeight);
    if (next === current) return;
    current = next;
    links.forEach((a, i) => a.setAttribute("aria-current", String(i === next)));
  };
  const onScroll = () => {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  };

  update();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
  };
}
