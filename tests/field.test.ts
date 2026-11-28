import { test, expect } from "bun:test";
import { createField } from "../src/experiments/field/sim";

test("the field fills the whole hero with scan-row dots", () => {
  const f = createField(1440, 900);
  expect(f.count).toBeGreaterThan(1500);
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < f.count; i++) { minY = Math.min(minY, f.homeY[i]); maxY = Math.max(maxY, f.homeY[i]); }
  expect(minY).toBeLessThan(900 * 0.15); // reaches the top
  expect(maxY).toBeGreaterThan(900 * 0.85); // and the bottom
});

test("dots near the pointer are pushed away and light up; far dots don't move", () => {
  const f = createField(800, 600);
  f.pointer(400, 300);
  for (let k = 0; k < 20; k++) f.step(1 / 60);
  let nearMoved = 0, farMoved = 0;
  for (let i = 0; i < f.count; i++) {
    const d = Math.hypot(f.homeX[i] - 400, f.homeY[i] - 300);
    const moved = Math.hypot(f.x[i] - f.homeX[i], f.y[i] - f.homeY[i]);
    if (d < 60) nearMoved = Math.max(nearMoved, moved);
    if (d > 300) farMoved = Math.max(farMoved, moved);
  }
  expect(nearMoved).toBeGreaterThan(8);
  expect(farMoved).toBeLessThan(0.5);
  expect(Math.max(...f.glow)).toBeGreaterThan(0.5);
});

test("once the pointer leaves, the dots settle back and the field reports rest", () => {
  const f = createField(800, 600);
  f.pointer(400, 300);
  for (let k = 0; k < 10; k++) f.step(1 / 60);
  f.pointer(null);
  let steps = 0;
  while (!f.atRest() && steps < 600) { f.step(1 / 60); steps++; }
  expect(steps).toBeLessThan(600);
  for (let i = 0; i < f.count; i++) expect(Math.hypot(f.x[i] - f.homeX[i], f.y[i] - f.homeY[i])).toBeLessThan(0.6);
});
