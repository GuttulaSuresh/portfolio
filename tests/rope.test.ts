import { GlobalRegistrator } from "@happy-dom/global-registrator";
GlobalRegistrator.register();
import { test, expect, afterAll } from "bun:test";
import { createRope, CHARM_DROP } from "../src/experiments/rope/sim";
import rope from "../src/experiments/rope/index";
afterAll(() => GlobalRegistrator.unregister());

const opts = { anchor: [200, 0] as [number, number], segment: 10 };

function energy(r: ReturnType<typeof createRope>) { return r.speed(); }

test("rope settles to rest under gravity", () => {
  const r = createRope(18, opts);
  r.grab(...r.charm()); r.drag(400, 120); for (let i = 0; i < 30; i++) r.step(1 / 60); r.release(900, 0);
  let i = 0;
  for (; i < 600; i++) { r.step(1 / 60); if (r.atRest()) break; }
  expect(i).toBeLessThan(600);
  const [cx, cy] = r.charm();
  expect(Math.abs(cx - 200)).toBeLessThan(3);
  expect(cy).toBeGreaterThan(160);
});

test("rope length constraint holds within 2 %", () => {
  const r = createRope(18, opts);
  r.grab(...r.charm()); r.drag(380, 40);
  for (let i = 0; i < 120; i++) r.step(1 / 60);
  r.release(0, 0);
  for (let i = 0; i < 60; i++) r.step(1 / 60);
  const p = r.points(); let len = 0;
  for (let k = 1; k < 18; k++) len += Math.hypot(p[2 * k] - p[2 * k - 2], p[2 * k + 1] - p[2 * k - 1]);
  expect(Math.abs(len - 17 * 10) / 170).toBeLessThan(0.02);
});

test("grab only catches the charm", () => {
  const r = createRope(18, opts);
  expect(r.grab(10, 10)).toBe(false);
  expect(r.grab(...r.charm())).toBe(true);
});

test("rope grab does not preventDefault outside the charm", async () => {
  document.body.innerHTML = `<div id="h" style="width:400px;height:360px"></div>`;
  const el = document.getElementById("h")!;
  await rope.mount(el, { reducedMotion: true, quality: "high" });
  const canvas = el.querySelector("canvas")!;
  const ev = new PointerEvent("pointerdown", { clientX: 5, clientY: 340, bubbles: true, cancelable: true, pointerId: 1 });
  canvas.dispatchEvent(ev);
  expect(ev.defaultPrevented).toBe(false);
  rope.unmount();
});

test("touch on the charm blocks page scroll; touch elsewhere does not", async () => {
  document.body.innerHTML = `<div id="h" style="width:400px;height:360px"></div>`;
  const el = document.getElementById("h")!;
  await rope.mount(el, { reducedMotion: true, quality: "high" });
  const canvas = el.querySelector("canvas")!;
  const touch = (x: number, y: number) => {
    const ev = new Event("touchstart", { bubbles: true, cancelable: true }) as any;
    ev.touches = [{ clientX: x, clientY: y }];
    canvas.dispatchEvent(ev);
    return ev.defaultPrevented;
  };
  expect(touch(5, 340)).toBe(false);
  const charm = (rope as any).__charmForTest();
  expect(touch(charm[0], charm[1])).toBe(true);
  rope.unmount();
});

test("the charm image's middle, below the rope end, is grabbable", () => {
  const r = createRope(18, { anchor: [200, 4], segment: 10 });
  for (let i = 0; i < 200; i++) r.step(1 / 60);
  const [cx, cy] = r.charm();
  expect(r.hits(cx, cy + CHARM_DROP)).toBe(true);
  expect(r.hits(cx, cy + 120)).toBe(false);
});
