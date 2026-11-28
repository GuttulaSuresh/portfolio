import type { Experiment } from "../contract";
import { generateScan } from "../../pipeline/scene";
import { createStream, type Out } from "./sim";
import { mulberry32 } from "../../pipeline/rng";

let cleanup: (() => void) | undefined;
let root: HTMLElement | undefined;
const SPEEDS = [1, 4, 15, 60, 400]; // clock ticks per second
const MHZ = 93.3;
const f = (n: number) => n.toLocaleString("en-US");

// Points flowing through the FPGA front end one clock at a time, with a live top-down map of what was kept.
const exp: Experiment = {
  mount(el, opts) {
    root = el;
    el.innerHTML = `
      <div class="stream">
        <div class="st-pipe">
          <div class="st-col"><p class="st-label mono">input · next points</p><ol class="st-queue mono"></ol></div>
          <div class="st-col st-hw"><p class="st-label mono">FPGA front end · this clock</p>
            <div class="st-reg mono"><p class="st-pt">waiting for the first clock</p><p class="st-tests"></p><p class="st-vox"></p></div></div>
          <div class="st-col"><p class="st-label mono">output · last points out</p><ol class="st-out mono"></ol></div>
        </div>
        <div class="st-bottom">
          <canvas class="st-map panel" aria-label="Top-down map of points that left the front end: green kept, red dropped, the crop window outlined."></canvas>
          <div class="st-side">
            <div class="st-controls">
              <button type="button" class="st-play">▶ play</button>
              <button type="button" class="st-step">step one clock</button>
              <label class="mono">speed <input type="range" class="st-speed" min="0" max="${SPEEDS.length - 1}" value="${SPEEDS.length - 1}"> <output class="st-speed-out">${SPEEDS[SPEEDS.length - 1]} clocks/s</output></label>
              <button type="button" class="st-reset">reset</button>
            </div>
            <dl class="st-stats">
              <div><dt class="mono">clock cycles</dt><dd class="st-cyc">0</dd></div>
              <div><dt class="mono">kept</dt><dd class="st-kept">0</dd></div>
              <div><dt class="mono">dropped by crop</dt><dd class="st-drop">0</dd></div>
              <div><dt class="mono">same work at ${MHZ} MHz</dt><dd class="st-time">0 ns</dd></div>
            </dl>
            <p class="st-note mono">One point in per clock, out one clock later. At ${MHZ} MHz that is about 93 million points per second; here it's slowed down so you can watch.</p>
          </div>
        </div>
      </div>`;
    const $ = <T extends Element>(s: string) => el.querySelector<T>(s)!;
    const scan = generateScan({ cols: 300, rows: 24 });
    const pts: number[][] = [];
    // shuffle a little so near and far points mix, like a spinning sensor's packets
    for (let i = 0; i < scan.points.length / 3; i += 1) pts.push([scan.points[3 * i], scan.points[3 * i + 1], scan.points[3 * i + 2]]);
    const rand = mulberry32(5); // proper seeded Fisher-Yates shuffle
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    let s = createStream(pts);
    const outs: Out[] = [];
    const canvas = $<HTMLCanvasElement>(".st-map"), ctx = canvas.getContext("2d");
    let w = 0, h = 0;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth || 400; h = canvas.clientHeight || 260; canvas.width = w * d; canvas.height = h * d; ctx?.setTransform(d, 0, 0, d, 0, 0); redraw(); };
    // map: x forward 0..90 m left-to-right, y ±20 m bottom-to-top
    const mx = (xcm: number) => 10 + (xcm / 9000) * (w - 20), my = (ycm: number) => h / 2 - (ycm / 2000) * (h / 2 - 10);
    const frame = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(74,222,128,.55)"; ctx.setLineDash([5, 4]);
      ctx.strokeRect(mx(50), my(1500), mx(8000) - mx(50), my(-1500) - my(1500));
      ctx.setLineDash([]); ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.font = "11px ui-monospace, monospace";
      ctx.fillText("crop window 0.5–80 m × ±15 m", mx(50) + 6, my(1500) + 14);
      ctx.fillStyle = "#ff8a5c"; ctx.fillRect(mx(0) - 3, my(0) - 3, 6, 6); // the sensor
    };
    const plot = (o: Out) => { if (!ctx) return; ctx.fillStyle = o.keep ? "rgba(74,222,128,.85)" : "rgba(248,113,113,.85)"; ctx.fillRect(mx(o.cm[0]) - 1, my(o.cm[1]) - 1, 2.4, 2.4); };
    const redraw = () => { frame(); outs.forEach(plot); };
    const fmt = (c: number[]) => `(${c.map(f).join(", ")}) cm`;
    const render = () => {
      $(".st-queue").innerHTML = pts.slice(pts.length - s.remaining(), pts.length - s.remaining() + 5).map((p) => `<li>${fmt(p.map((v) => Math.round(v * 100)))}</li>`).join("") || "<li>no more points</li>";
      const r = s.inFlight();
      $(".st-pt").textContent = r ? `point ${fmt(r.cm)}` : "pipeline empty";
      $(".st-tests").innerHTML = r ? `crop: x ${r.cm[0] >= 50 && r.cm[0] <= 8000 ? "✓" : "✗"} · y ${Math.abs(r.cm[1]) <= 1500 ? "✓" : "✗"} · z ${r.cm[2] >= -100 && r.cm[2] <= 500 ? "✓" : "✗"} → <b class="${r.keep ? "ok" : "no"}">${r.keep ? "keep" : "drop"}</b>` : "";
      $(".st-vox").textContent = r ? `voxel index (${r.voxel.join(", ")}) via ×69,906 >> 20` : "";
      $(".st-out").innerHTML = outs.slice(-5).reverse().map((o) => `<li class="${o.keep ? "ok" : "no"}">${o.keep ? "kept" : "dropped"} · voxel (${o.voxel.join(", ")})</li>`).join("");
      $(".st-cyc").textContent = f(s.cycles); $(".st-kept").textContent = f(s.kept); $(".st-drop").textContent = f(s.dropped);
      const ns = (s.cycles / (MHZ * 1e6)) * 1e9;
      $(".st-time").textContent = ns < 1000 ? `${ns.toFixed(1)} ns` : `${(ns / 1000).toFixed(2)} µs`;
      $(".st-reg").classList.remove("pulse"); void (el as HTMLElement).offsetWidth; $(".st-reg").classList.add("pulse");
    };
    const tick = () => { const o = s.tick(); if (o) { outs.push(o); plot(o); } };
    let raf = 0, playing = false, acc = 0, last = 0;
    const speed = () => SPEEDS[Number($<HTMLInputElement>(".st-speed").value)];
    const loop = (t: number) => {
      const dt = last ? (t - last) / 1000 : 0; last = t; acc += dt * speed();
      let n = Math.floor(acc); acc -= n;
      while (n-- > 0 && s.remaining() + (s.inFlight() ? 1 : 0) > 0) tick();
      render();
      if (s.remaining() === 0 && !s.inFlight()) stop();
      else raf = requestAnimationFrame(loop);
    };
    const play = () => { if (playing) return; playing = true; last = 0; $(".st-play").textContent = "❚❚ pause"; raf = requestAnimationFrame(loop); };
    const stop = () => { playing = false; cancelAnimationFrame(raf); raf = 0; $(".st-play").textContent = "▶ play"; };
    $(".st-play").addEventListener("click", () => (playing ? stop() : play()));
    $(".st-step").addEventListener("click", () => { stop(); tick(); render(); });
    $(".st-reset").addEventListener("click", () => { stop(); s = createStream(pts); outs.length = 0; redraw(); render(); });
    $(".st-speed").addEventListener("input", () => { $(".st-speed-out").textContent = `${speed()} clocks/s`; });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(size) : undefined;
    ro?.observe(canvas);
    size(); render();
    if (!opts.reducedMotion) play();
    cleanup = () => { stop(); ro?.disconnect(); };
  },
  unmount() { cleanup?.(); if (root) root.innerHTML = ""; cleanup = root = undefined; },
};
export default exp;
