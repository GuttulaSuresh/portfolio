import { test, expect } from "bun:test";
import fx from "./fixtures/seed7.json";
import { generateScan } from "../src/pipeline/scene";

const pyN = fx.raw.length / 3;
const share = (labels: ArrayLike<number>, v: number) => { let c = 0; for (let i = 0; i < labels.length; i++) if (labels[i] === v) c++; return c / labels.length; };

test("default scan size near python", () => {
  const s = generateScan({});
  const n = s.points.length / 3;
  console.log(`points ts ${n} vs python ${pyN}`);
  expect(Math.abs(n - pyN) / pyN).toBeLessThan(0.02);
  expect(s.labels.length).toBe(n);
});

test("dropout fraction near 3 %", () => {
  const all = generateScan({ dropout: 0, noisePoints: 0 }).points.length;
  const kept = generateScan({ noisePoints: 0 }).points.length;
  expect(1 - kept / all).toBeGreaterThan(0.02);
  expect(1 - kept / all).toBeLessThan(0.04);
});

test("ground label share within 5 points of fixture's", () => {
  const ts = share(generateScan({}).labels, 0), py = share(fx.labels, 0);
  console.log(`ground share ts ${(ts * 100).toFixed(1)} % vs python ${(py * 100).toFixed(1)} %`);
  expect(Math.abs(ts - py)).toBeLessThan(0.05);
});

test("stray returns are labelled -1 and count noisePoints", () => {
  expect(share(generateScan({ noisePoints: 300 }).labels, -1) * (generateScan({}).labels.length)).toBeCloseTo(300, 0);
});

test("same seed is deterministic, different seed differs", () => {
  const a = generateScan({ seed: 3 }).points, b = generateScan({ seed: 3 }).points, c = generateScan({ seed: 4 }).points;
  expect(a).toEqual(b);
  expect(a).not.toEqual(c);
});

test("points are finite and within max range", () => {
  const p = generateScan({}).points;
  for (let i = 0; i < p.length; i += 3) {
    expect(Number.isFinite(p[i] + p[i + 1] + p[i + 2])).toBe(true);
    expect(Math.hypot(p[i], p[i + 1], p[i + 2] - 1.8)).toBeLessThan(201);
  }
});

test("low quality (cols 600, rows 32) runs under 150 ms in bun", () => {
  generateScan({ cols: 600, rows: 32 });
  const t = performance.now();
  generateScan({ cols: 600, rows: 32 });
  expect(performance.now() - t).toBeLessThan(150);
});
