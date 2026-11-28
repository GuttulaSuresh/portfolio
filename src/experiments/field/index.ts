import type { Experiment } from "../contract";
import { createField, type Field } from "./sim";

let cleanup: (() => void) | undefined;
let root: HTMLElement | undefined;

// The playable opening: scan-row dots across the whole hero that part and glow around the pointer.
const exp: Experiment = {
  mount(el, opts) {
    root = el;
    el.innerHTML = `<canvas class="field-canvas" aria-hidden="true"></canvas>`;
    const canvas = el.querySelector("canvas")!, ctx = canvas.getContext("2d");
    const hero = el.closest<HTMLElement>(".arrival") ?? el;
    let field: Field, w = 0, h = 0, raf = 0, last = 0;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth || 800; h = canvas.clientHeight || 600;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      field = createField(w, h);
      draw();
    };
    const draw = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      const c = field.cursor();
      if (c) { // soft halo that follows the pointer
        const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 170);
        g.addColorStop(0, "rgba(255,138,92,0.22)"); g.addColorStop(0.5, "rgba(255,138,92,0.07)"); g.addColorStop(1, "rgba(255,138,92,0)");
        ctx.fillStyle = g; ctx.fillRect(c[0] - 170, c[1] - 170, 340, 340);
      }
      for (let i = 0; i < field.count; i++) {
        const g = field.glow[i], depth = field.homeY[i] / h; // nearer rows: bigger, brighter
        const r = 1.1 + 1.4 * depth + g * 2.4;
        ctx.fillStyle = g > 0.05 ? `rgba(255,${Math.round(160 - 40 * g)},${Math.round(100 - 50 * g)},${0.45 + 0.55 * g})` : `rgba(190,215,240,${0.22 + 0.33 * depth})`;
        ctx.fillRect(field.x[i] - r / 2, field.y[i] - r / 2, r, r);
      }
    };
    const frame = (t: number) => {
      const dt = Math.min(1 / 30, last ? (t - last) / 1000 : 1 / 60);
      last = t;
      field.step(dt);
      draw();
      if (field.atRest()) { raf = 0; last = 0; } else raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const at = (cx: number, cy: number) => { const r = canvas.getBoundingClientRect(); field.pointer(cx - r.left, cy - r.top); wake(); };
    const onMove = (e: PointerEvent) => { if (!opts.reducedMotion) at(e.clientX, e.clientY); };
    const onLeave = () => { field.pointer(null); wake(); };
    hero.addEventListener("pointermove", onMove);
    hero.addEventListener("pointerdown", onMove);
    hero.addEventListener("pointerleave", onLeave);
    hero.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") onLeave(); });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(size) : undefined;
    ro?.observe(canvas);
    size();
    cleanup = () => {
      cancelAnimationFrame(raf); ro?.disconnect();
      hero.removeEventListener("pointermove", onMove); hero.removeEventListener("pointerdown", onMove); hero.removeEventListener("pointerleave", onLeave);
    };
  },
  unmount() { cleanup?.(); if (root) root.innerHTML = ""; cleanup = root = undefined; },
};
export default exp;
