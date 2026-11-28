import type { Experiment } from "../contract";

// github-place: the shared pixel canvas on Val Town. The only outside request on the page, loaded lazily.
const BASE = "https://guttulasuresh--117b3d40dbcc11f182981607ee4eb77e.web.val.run";
export const PLACE_SVG = `${BASE}/canvas.svg?theme=dark`;
export const PLACE_TAP = `${BASE}/tap`;
export const FALLBACK = `${import.meta.env?.BASE_URL ?? "/"}img/place-fallback.svg`;

let root: HTMLElement | undefined;
const exp: Experiment = {
  mount(el) {
    root = el;
    el.innerHTML = `<figure class="place">
      <a href="${PLACE_TAP}" target="_blank" rel="noopener"><img ismap src="${PLACE_SVG}" loading="lazy" decoding="async" width="846" height="880" alt="Shared pixel canvas. Pick a color, then click a square."></a>
      <figcaption class="mono">live canvas · click a square to paint it (opens the canvas in a new tab)</figcaption></figure>`;
    const img = el.querySelector("img")!;
    const caption = el.querySelector("figcaption")!; // held directly: the error can arrive after unmount
    img.addEventListener("error", () => {
      img.setAttribute("src", FALLBACK);
      caption.textContent = "offline preview · the live canvas didn't load";
    }, { once: true });
  },
  unmount() { if (root) root.innerHTML = ""; root = undefined; },
};
export default exp;
