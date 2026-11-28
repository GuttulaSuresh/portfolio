import type { Experiment } from "../contract";
import { createRope, type Rope } from "./sim";
import { canvasToy } from "../../lib/canvas-toy";

let dispose: (() => void) | undefined;
let root: HTMLElement | undefined;
let current: Rope | undefined;

// MyDangle's own lemon-and-chilli charm art, hung from its top like in the app (pivot 8% down the image).
const CHARM_SIZE = 84;
let charmImg: HTMLImageElement | undefined;
function drawCharmImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, angle: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.shadowColor = "rgb(0 0 0 / .45)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
  ctx.drawImage(img, -CHARM_SIZE / 2, -CHARM_SIZE * 0.08, CHARM_SIZE, CHARM_SIZE);
  ctx.restore();
}

// Simple drawn stand-in, shown only until the real art has loaded.
function drawCharm(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.strokeStyle = "#c9c3b8"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 30); ctx.stroke(); // thread through the charm
  ctx.fillStyle = "#e8c43a"; // lemon
  ctx.beginPath(); ctx.ellipse(0, 6, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f3da6a"; ctx.beginPath(); ctx.ellipse(-5, 2, 5, 3, -0.5, 0, Math.PI * 2); ctx.fill();
  const chilli = (dx: number, len: number, col: string) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(dx - 3.5, 20); ctx.quadraticCurveTo(dx - 4, 20 + len * 0.7, dx + 1.5, 20 + len); ctx.quadraticCurveTo(dx + 4, 20 + len * 0.6, dx + 3.5, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#3f7a3a"; ctx.fillRect(dx - 2.5, 17, 5, 4);
  };
  chilli(-7, 30, "#3f8f3a"); chilli(0, 36, "#3f8f3a"); chilli(7, 30, "#3f8f3a");
  ctx.restore();
}

const exp: Experiment = {
  mount(el) {
    root = el;
    let rope: Rope | undefined;
    let lastMove: { x: number; y: number; t: number; vx: number; vy: number } | undefined;
    const toy = canvasToy(el, "A lemon-and-chilli charm hanging on a rope. Grab the charm and fling it.", (ctx, w) => {
      const p = rope!.points(), n = p.length / 2;
      ctx.strokeStyle = "#8d939b"; ctx.lineWidth = 2; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 1; i < n; i++) ctx.lineTo(p[2 * i], p[2 * i + 1]); ctx.stroke();
      ctx.fillStyle = "#262b31"; ctx.fillRect(w / 2 - 30, 0, 60, 4); // the "mirror" it hangs from
      const ang = Math.atan2(p[2 * n - 1] - p[2 * n - 3], p[2 * n - 2] - p[2 * n - 4]) - Math.PI / 2;
      if (charmImg?.complete && charmImg.naturalWidth) drawCharmImage(ctx, charmImg, p[2 * n - 2], p[2 * n - 1], ang);
      else drawCharm(ctx, p[2 * n - 2], p[2 * n - 1], ang);
    }, (dt) => { rope!.step(dt); return rope!.grabbed() || !rope!.atRest(); });
    const [w] = toy.size();
    rope = current = createRope(18, { anchor: [w / 2, 4], segment: 10 });
    for (let i = 0; i < 5; i++) rope.step(1 / 60);
    toy.paint();
    if (!charmImg) {
      charmImg = new Image();
      charmImg.decoding = "async";
      charmImg.src = `${import.meta.env.BASE_URL}img/mydangle/lemon-chilli-charm.webp`;
    }
    if (!charmImg.complete) charmImg.addEventListener("load", () => toy.paint(), { once: true });

    const onDown = (e: PointerEvent) => {
      const [x, y] = toy.local(e);
      if (!rope!.grab(x, y)) return; // let the page scroll
      e.preventDefault();
      toy.canvas.setPointerCapture?.(e.pointerId);
      lastMove = { x, y, t: performance.now(), vx: 0, vy: 0 };
      toy.wake();
    };
    const onMove = (e: PointerEvent) => {
      if (!rope!.grabbed() || !lastMove) return;
      const [x, y] = toy.local(e), t = performance.now(), dt = Math.max(1, t - lastMove.t) / 1000;
      lastMove = { x, y, t, vx: (x - lastMove.x) / dt, vy: (y - lastMove.y) / dt };
      rope!.drag(x, y);
    };
    const onUp = () => {
      if (!rope!.grabbed()) return;
      const v = lastMove && performance.now() - lastMove.t < 80 ? lastMove : { vx: 0, vy: 0 };
      rope!.release(Math.max(-2500, Math.min(2500, v.vx)), Math.max(-2500, Math.min(2500, v.vy)));
      toy.wake();
    };
    // Touch: block page scrolling only when the finger lands on the charm, so the rest of the canvas still scrolls.
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0], r = toy.canvas.getBoundingClientRect();
      if (t && rope!.hits(t.clientX - r.left, t.clientY - r.top)) e.preventDefault();
    };
    toy.canvas.addEventListener("touchstart", onTouch, { passive: false });
    toy.canvas.addEventListener("pointerdown", onDown);
    toy.canvas.addEventListener("pointermove", onMove);
    toy.canvas.addEventListener("pointerup", onUp);
    toy.canvas.addEventListener("pointercancel", onUp);
    dispose = toy.dispose;
  },
  unmount() { dispose?.(); if (root) root.innerHTML = ""; dispose = root = current = undefined; },
};
(exp as Experiment & { __charmForTest(): [number, number] }).__charmForTest = () => current!.charm();
export default exp;
