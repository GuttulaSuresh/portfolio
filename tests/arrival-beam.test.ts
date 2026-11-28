import { test, expect } from "bun:test";
import { updateGlow, mixColors, idleAim, rate } from "../src/experiments/arrival/beam";

const sx = new Float32Array([100, 200, 300]), sy = new Float32Array([100, 100, 100]);

test("the beam lights only points under it, and counts newly lit ones once", () => {
  const g = new Float32Array(3);
  expect(updateGlow(g, sx, sy, 105, 100, 20, 1 / 60)).toBe(1);
  expect([...g]).toEqual([1, 0, 0]);
  expect(updateGlow(g, sx, sy, 105, 100, 20, 1 / 60)).toBe(0); // already lit
});

test("lit points fade to dark after the beam moves on", () => {
  const g = new Float32Array([1, 0, 0]);
  for (let i = 0; i < 120; i++) updateGlow(g, sx, sy, 300, 100, 20, 1 / 60); // 2 s on the third point
  expect(g[0]).toBe(0);
  expect(g[2]).toBe(1);
});

test("dark points stay dim but keep their hue; lit points are brighter", () => {
  const base = new Float32Array([0.8, 0.4, 0.2, 0.8, 0.4, 0.2]), out = new Float32Array(6);
  mixColors(out, base, new Float32Array([0, 1]));
  expect(out[0] / out[1]).toBeCloseTo(2);
  expect(out[3]).toBeGreaterThan(out[0] * 3);
  for (const v of out) expect(v).toBeLessThanOrEqual(1);
});

test("the idle sweep stays inside the view", () => {
  for (let t = 0; t < 20; t += 0.37) {
    const [x, y] = idleAim(t, 1000, 600);
    expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(1000);
    expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(600);
  }
});

test("points-per-second rate converges to the steady count", () => {
  let r = 0;
  for (let i = 0; i < 300; i++) r = rate(r, 100, 1 / 60);
  expect(r).toBeCloseTo(6000, -2);
});
