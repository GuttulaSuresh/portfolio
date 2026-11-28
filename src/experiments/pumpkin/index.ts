import type { Experiment } from "../contract";
import { createPumpkin, type Pumpkin } from "./sim";
import { canvasToy } from "../../lib/canvas-toy";

let dispose: (() => void) | undefined;
let root: HTMLElement | undefined;

function drawPumpkin(ctx: CanvasRenderingContext2D, x: number, y: number, flicker: number) {
  ctx.save(); ctx.translate(x, y);
  // camphor flame
  const fh = 26 + flicker * 6;
  const grad = ctx.createRadialGradient(0, -38, 2, 0, -38, 30);
  grad.addColorStop(0, "rgba(255,190,90,.55)"); grad.addColorStop(1, "rgba(255,120,40,0)");
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, -38, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd27a";
  ctx.beginPath(); ctx.moveTo(-6, -26); ctx.quadraticCurveTo(-7, -26 - fh * 0.6, 0, -26 - fh); ctx.quadraticCurveTo(7, -26 - fh * 0.6, 6, -26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f4efe4"; ctx.fillRect(-7, -27, 14, 5); // the camphor block
  // pumpkin body, ribbed
  for (const [dx, rx] of [[-16, 18], [16, 18], [-7, 17], [7, 17], [0, 15]] as const) {
    ctx.fillStyle = dx === 0 ? "#e8873a" : "#d9742c";
    ctx.beginPath(); ctx.ellipse(dx, 0, rx, 24, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#4d6b2f"; ctx.fillRect(-3, -28, 6, 6);
  ctx.restore();
}

const exp: Experiment = {
  mount(el, opts) {
    root = el;
    let pk: Pumpkin | undefined;
    let t = 0, following = false;
    const toy = canvasToy(el, "A pumpkin with a camphor flame. Touch it and it follows you; bring it to the bottom and it smashes.", (ctx, w, h) => {
      ctx.strokeStyle = "#262b31"; ctx.beginPath(); ctx.moveTo(0, h - 0.5); ctx.lineTo(w, h - 0.5); ctx.stroke();
      if (!pk!.shattered) { drawPumpkin(ctx, pk!.x, pk!.y, opts.reducedMotion ? 0 : Math.sin(t * 23) * 0.5 + Math.sin(t * 37) * 0.5); return; }
      for (const f of pk!.fragments) {
        ctx.save(); ctx.globalAlpha = f.alpha; ctx.translate(f.x, f.y); ctx.rotate(f.rot);
        ctx.fillStyle = f.seed ? "#f2e6c4" : "#d9742c";
        ctx.beginPath(); f.seed ? ctx.ellipse(0, 0, f.r, f.r * 0.6, 0, 0, Math.PI * 2) : (ctx.moveTo(-f.r, 0), ctx.lineTo(f.r * 0.4, -f.r * 0.8), ctx.lineTo(f.r, f.r * 0.5)); ctx.fill();
        ctx.restore();
      }
    }, (dt) => {
      t += dt; pk!.step(dt);
      const moving = Math.hypot(pk!.vx, pk!.vy) > 1;
      return pk!.shattered || following || moving;
    });
    const [w, h] = toy.size();
    pk = createPumpkin({ width: w, height: h });
    toy.paint();
    const near = (x: number, y: number) => !pk!.shattered && Math.hypot(x - pk!.x, y - pk!.y) < 40;
    const onDown = (e: PointerEvent) => {
      const [x, y] = toy.local(e);
      if (!near(x, y)) return;
      e.preventDefault();
      toy.canvas.setPointerCapture?.(e.pointerId);
      following = true; pk!.follow(x, y); toy.wake();
    };
    const onMove = (e: PointerEvent) => {
      const [x, y] = toy.local(e);
      if (!following && e.pointerType === "mouse" && near(x, y)) following = true; // a mouse just has to touch it
      if (following) { pk!.follow(x, y); toy.wake(); }
    };
    const onUp = (e: PointerEvent) => { if (e.pointerType !== "mouse") { following = false; pk!.stop(); } };
    const onLeave = () => { following = false; pk!.stop(); };
    // Touch: block page scrolling only when the finger lands on the pumpkin.
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0], r = toy.canvas.getBoundingClientRect();
      if (t && near(t.clientX - r.left, t.clientY - r.top)) e.preventDefault();
    };
    toy.canvas.addEventListener("touchstart", onTouch, { passive: false });
    toy.canvas.addEventListener("pointerdown", onDown);
    toy.canvas.addEventListener("pointermove", onMove);
    toy.canvas.addEventListener("pointerup", onUp);
    toy.canvas.addEventListener("pointerleave", onLeave);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { const [nw, nh] = toy.size(); pk!.resize(nw, nh); }) : undefined;
    ro?.observe(toy.canvas);
    dispose = () => { ro?.disconnect(); toy.dispose(); };
  },
  unmount() { dispose?.(); if (root) root.innerHTML = ""; dispose = root = undefined; },
};
export default exp;
