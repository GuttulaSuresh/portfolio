import type { ScanOpts } from "../../pipeline/scene";

export interface Sliders { beams: number; noiseCm: number; dropoutPct: number }
export const SLIDER_RANGES = { beams: [16, 64], noiseCm: [0, 10], dropoutPct: [0, 20] } as const;
export const DEFAULT_SLIDERS: Sliders = { beams: 64, noiseCm: 2, dropoutPct: 3 }; // lidar-prep's defaults

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** Slider positions → scene options. Always the light 600-column scan so dragging stays smooth. */
export function sliderToOpts(s: Sliders, seed: number): ScanOpts {
  return {
    seed,
    cols: 600,
    rows: Math.round(clamp(s.beams, SLIDER_RANGES.beams)),
    rangeNoiseM: clamp(s.noiseCm, SLIDER_RANGES.noiseCm) / 100,
    dropout: clamp(s.dropoutPct, SLIDER_RANGES.dropoutPct) / 100,
  };
}

export function describeScan(labels: Int32Array, rays: number): string {
  let stray = 0;
  for (const l of labels) if (l === -1) stray++;
  const f = (n: number) => n.toLocaleString("en-US");
  return `${f(labels.length)} returns from ${f(rays)} rays · ${f(stray)} stray (dust, rain, multipath)`;
}
