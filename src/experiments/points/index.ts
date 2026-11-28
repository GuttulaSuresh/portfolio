import type { Experiment, MountOptions } from "../contract";
import { latestOnly, type SerializedRun } from "./protocol";
import { renderBars } from "./bars";
import { STAGES, stageCloud, type StageId } from "./view";
import { createPointsView, type PointsView } from "../../lib/three-points";

let worker: Worker | undefined;
let view: PointsView | undefined;
let root: HTMLElement | undefined;
let onKey: ((e: KeyboardEvent) => void) | undefined;
// The last finished run is kept across mounts, so scrolling back doesn't recompute it.
let lastRun: SerializedRun | undefined;

const exp: Experiment = {
  mount(el: HTMLElement, opts: MountOptions) {
    root = el;
    el.innerHTML = `
      <div class="pts" tabindex="0" aria-label="Live lidar pipeline. Keys 1 to 5 switch stages.">
        <div class="pts-stage panel"><canvas class="pts-canvas" aria-hidden="true"></canvas>
          <p class="pts-status mono" role="status">casting ${opts.quality === "high" ? "76,800" : "19,200"} rays…</p></div>
        <div class="pts-controls" role="group" aria-label="Pipeline stage">
          ${STAGES.map((s) => `<button type="button" data-stage="${s.id}" aria-pressed="false"><span class="mono">${s.key}</span> ${s.label}</button>`).join("")}
          <button type="button" class="pts-rerun">new street ↻</button>
        </div>
        <p class="pts-caption mono" aria-live="polite"></p>
        <div class="pts-bars"></div>
      </div>`;
    const $ = <T extends Element>(s: string) => el.querySelector<T>(s)!;
    try {
      view = createPointsView($<HTMLCanvasElement>(".pts-canvas"), { ...opts, onLost: opts.onFail, camera: { position: [6, -8.125, 7.375], target: [26, 0, 0.5] } } /* 1.25x the previous distance: cloud ~20% smaller (principal) */);
    } catch {
      // No WebGL: keep the timings and captions, which don't need it.
      view = undefined;
      $<HTMLElement>(".pts-stage").classList.add("no-webgl");
      $(".pts-status").textContent = "3D view unavailable on this device; timings still run below.";
    }

    const runs = latestOnly();
    let current: SerializedRun | undefined = lastRun;
    let stage: StageId = "boxes";
    let seed = 7;

    const showStage = (id: StageId) => {
      stage = id;
      el.querySelectorAll<HTMLButtonElement>("[data-stage]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.stage === id)));
      if (!current) return;
      const s = stageCloud(current, id);
      view?.show(s.cloud, s.colors, s.boxes);
      $(".pts-caption").textContent = STAGES.find((x) => x.id === id)!.caption(current);
    };

    worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<SerializedRun>) => {
      if (!runs.accept(e.data.runId)) return;
      current = lastRun = e.data;
      if (view) $(".pts-status").textContent = "";
      renderBars($(".pts-bars"), current.stages, current.raw.length / 3);
      showStage(stage);
    };
    worker.onerror = () => { $(".pts-status").textContent = "the pipeline couldn't run in this browser"; };
    const start = () => {
      if (view) $(".pts-status").textContent = "casting rays…";
      worker!.postMessage({ runId: runs.next(), quality: opts.quality, seed });
    };

    el.querySelectorAll<HTMLButtonElement>("[data-stage]").forEach((b) => b.addEventListener("click", () => showStage(b.dataset.stage as StageId)));
    $(".pts-rerun").addEventListener("click", () => { seed = (Math.random() * 1e9) | 0; start(); });
    onKey = (e) => {
      const s = STAGES.find((x) => x.key === e.key);
      if (s && !e.metaKey && !e.ctrlKey && !e.altKey) showStage(s.id);
    };
    $<HTMLElement>(".pts").addEventListener("keydown", onKey);
    if (current) { $(".pts-status").textContent = view ? "" : $(".pts-status").textContent; renderBars($(".pts-bars"), current.stages, current.raw.length / 3); showStage(stage); }
    else start();
  },
  unmount() {
    worker?.terminate();
    view?.dispose();
    if (root) root.innerHTML = "";
    worker = view = root = onKey = undefined;
  },
};
export default exp;
