import type { Experiment } from "../contract";
import { generateScan } from "../../pipeline/scene";
import { arrivalColors } from "../arrival/colors";
import { createPointsView, type PointsView } from "../../lib/three-points";
import { DEFAULT_SLIDERS, SLIDER_RANGES, describeScan, sliderToOpts, type Sliders } from "./model";

let view: PointsView | undefined;
let root: HTMLElement | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

const SLIDERS = [
  { key: "beams", label: "beams (vertical channels)", unit: "", step: 1 },
  { key: "noiseCm", label: "range noise", unit: " cm", step: 0.5 },
  { key: "dropoutPct", label: "dropout", unit: " %", step: 1 },
] as const;

// What a sensor actually returns: change the beams, noise and dropout and the scene is recast.
const exp: Experiment = {
  mount(el, opts) {
    root = el;
    const s: Sliders = { ...DEFAULT_SLIDERS };
    el.innerHTML = `
      <div class="photon">
        <div class="pts-stage photon-stage panel"><canvas class="pts-canvas" aria-hidden="true"></canvas></div>
        <div class="photon-sliders">${SLIDERS.map((d) => `
          <label class="slider"><span class="mono">${d.label} <output data-out="${d.key}">${s[d.key]}${d.unit}</output></span>
            <input type="range" data-key="${d.key}" min="${SLIDER_RANGES[d.key][0]}" max="${SLIDER_RANGES[d.key][1]}" step="${d.step}" value="${s[d.key]}"></label>`).join("")}
        </div>
        <p class="pts-caption mono photon-caption" aria-live="polite"></p>
      </div>`;
    view = createPointsView(el.querySelector("canvas")!, { ...opts, onLost: opts.onFail, autoRotate: false, camera: { position: [3.125, -7.5, 6.25], target: [25, 0, 0] } /* 1.25x the previous distance: cloud ~20% smaller (principal) */ });
    const cast = () => {
      const o = sliderToOpts(s, 7);
      const scan = generateScan(o);
      // One vivid colour per object, a blue-teal road, and stray returns in orange (as the text says).
      const colors = arrivalColors(scan.points, scan.labels, scan.boxes.map((b) => b.kind));
      for (let i = 0; i < scan.labels.length; i++) if (scan.labels[i] === -1) { colors[3 * i] = 1; colors[3 * i + 1] = 0.42; colors[3 * i + 2] = 0.24; }
      view!.show(scan.points, colors);
      el.querySelector(".photon-caption")!.textContent = describeScan(scan.labels, o.cols! * o.rows!);
    };
    el.querySelectorAll<HTMLInputElement>("input[type=range]").forEach((input) => input.addEventListener("input", () => {
      const key = input.dataset.key as keyof Sliders, d = SLIDERS.find((x) => x.key === key)!;
      s[key] = Number(input.value);
      el.querySelector(`[data-out="${key}"]`)!.textContent = `${input.value}${d.unit}`;
      clearTimeout(timer);
      timer = setTimeout(cast, 100);
    }));
    cast();
  },
  unmount() {
    clearTimeout(timer);
    view?.dispose();
    if (root) root.innerHTML = "";
    view = root = timer = undefined;
  },
};
export default exp;
