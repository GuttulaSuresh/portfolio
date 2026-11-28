import { test, expect } from "bun:test";
import { createPumpkin } from "../src/experiments/pumpkin/sim";

test("pumpkin follows the pointer", () => {
  const p = createPumpkin({ width: 400, height: 360 });
  for (let i = 0; i < 120; i++) { p.follow(300, 100); p.step(1 / 60); }
  expect(Math.abs(p.x - 300)).toBeLessThan(2);
  expect(p.shattered).toBe(false);
});

test("pumpkin shatters near bottom", () => {
  const p = createPumpkin({ width: 400, height: 360 });
  for (let i = 0; i < 120 && !p.shattered; i++) { p.follow(200, 350); p.step(1 / 60); }
  expect(p.shattered).toBe(true);
  expect(p.fragments.length).toBeGreaterThan(8);
});

test("fragments settle, fade, and the pumpkin comes back after 3 s", () => {
  const p = createPumpkin({ width: 400, height: 360 });
  for (let i = 0; i < 120 && !p.shattered; i++) { p.follow(200, 350); p.step(1 / 60); }
  for (let i = 0; i < 60 * 2; i++) p.step(1 / 60);
  for (const f of p.fragments) expect(f.y).toBeLessThanOrEqual(360);
  for (let i = 0; i < 60 * 1.2; i++) p.step(1 / 60);
  expect(p.shattered).toBe(false);
});
