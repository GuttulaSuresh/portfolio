import type { Stage } from "../../pipeline/types";

/** lidar-prep README, synthetic seed 7, Intel i9 laptop, NumPy + scikit-learn, single run. */
export const REFERENCE_RUN = [
  { name: "crop", ms: 2.1 }, { name: "voxel", ms: 95.4 }, { name: "ground", ms: 42.0 },
  { name: "cluster", ms: 142.0 }, { name: "boxes", ms: 2.5 },
] as const;
// The README states the total separately; the rounded stages sum to 284.0.
export const REFERENCE_TOTAL_MS = 284.1;
export const FRAME_BUDGET_MS = 100;

const fmt = (ms: number) => `${ms.toFixed(1)} ms`;

function row(label: string, stages: readonly { name: string; ms: number }[], scale: number, kind: string, total = stages.reduce((a, s) => a + s.ms, 0)): string {
  const segs = stages.map((s) =>
    `<span class="seg seg-${s.name}" data-stage="${s.name}" style="width:${((s.ms / scale) * 100).toFixed(3)}%" title="${s.name} ${fmt(s.ms)}"></span>`).join("");
  return `<div class="bar-row bar-${kind}"><p class="bar-label mono">${label} <b>${fmt(total)}</b></p><div class="bar">${segs}</div></div>`;
}

/** Stacked per-stage bars for this device's live run and the README reference run, against the 100 ms frame budget. */
export function renderBars(el: HTMLElement, live: Stage[], points: number) {
  const liveTotal = live.reduce((a, s) => a + s.ms, 0);
  const refTotal = REFERENCE_TOTAL_MS;
  const scale = Math.max(liveTotal, refTotal, FRAME_BUDGET_MS) * 1.05;
  const legend = live.map((s) => `<li><span class="swatch seg-${s.name}"></span>${s.name} <span class="mono">${fmt(s.ms)}</span></li>`).join("");
  el.innerHTML = `
    <div class="bars" style="--budget:${((FRAME_BUDGET_MS / scale) * 100).toFixed(3)}%">
      ${row(`your device, ${points.toLocaleString("en-US")} points`, live, scale, "live")}
      ${row("reference run, Intel i9, NumPy", REFERENCE_RUN, scale, "ref", REFERENCE_TOTAL_MS)}
      <p class="budget-label mono">100 ms frame budget (10 Hz lidar)</p>
    </div>
    <ul class="bar-legend">${legend}</ul>
    <p class="bar-note">Measured just now in your browser, one core, no tuning. A 10 Hz lidar leaves 100 ms per frame for everything, and tracking and planning still have to fit after this.</p>`;
}
