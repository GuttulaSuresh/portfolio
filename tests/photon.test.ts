import { test, expect } from "bun:test";
import { sliderToOpts, describeScan } from "../src/experiments/photon/model";
import { revealCount, runReveal, columnOrder } from "../src/experiments/arrival/reveal";
import { parseProject, renderLayers } from "../src/content/schema";

test("slider maps to generateScan opts", () => {
  expect(sliderToOpts({ beams: 32, noiseCm: 5, dropoutPct: 10 }, 7)).toEqual({ seed: 7, cols: 600, rows: 32, rangeNoiseM: 0.05, dropout: 0.1 });
});

test("slider values are clamped to the stated ranges", () => {
  expect(sliderToOpts({ beams: 200, noiseCm: -3, dropoutPct: 90 }, 1)).toMatchObject({ rows: 64, rangeNoiseM: 0, dropout: 0.2 });
  expect(sliderToOpts({ beams: 2, noiseCm: 50, dropoutPct: -1 }, 1)).toMatchObject({ rows: 16, rangeNoiseM: 0.1, dropout: 0 });
});

test("describeScan counts returns and stray points", () => {
  expect(describeScan(new Int32Array([0, 0, 3, -1, -1]), 600 * 16)).toBe("5 returns from 9,600 rays · 2 stray (dust, rain, multipath)");
});

test("revealCount grows to the total by the duration and never beyond", () => {
  expect(revealCount(0, 1000, 2500)).toBe(0);
  expect(revealCount(1250, 1000, 2500)).toBeGreaterThan(400);
  expect(revealCount(2500, 1000, 2500)).toBe(1000);
  expect(revealCount(9999, 1000, 2500)).toBe(1000);
});

test("arrival loop stops after reveal", async () => {
  let t = 0, frames = 0;
  const queue: FrameRequestCallback[] = [];
  const raf = (cb: FrameRequestCallback) => { queue.push(cb); return queue.length; };
  const seen: number[] = [];
  const done = runReveal(500, (n) => seen.push(n), { raf, now: () => t, durationMs: 2500 });
  while (queue.length) { t += 100; frames++; queue.shift()!(t); }
  await done;
  expect(seen.at(-1)).toBe(500);
  expect(frames).toBeLessThanOrEqual(27);
  expect(queue.length).toBe(0);
});

test("reduced motion reveal paints the finished frame at once", async () => {
  const seen: number[] = [];
  await runReveal(500, (n) => seen.push(n), { reducedMotion: true });
  expect(seen).toEqual([500]);
});

test("columnOrder sorts points left to right by azimuth", () => {
  const p = new Float32Array([10, 5, 0, 10, -5, 0, 10, 0, 0]); // left, right, centre
  const sorted = columnOrder(p);
  expect([...sorted]).toEqual([10, 5, 0, 10, 0, 0, 10, -5, 0]);
});

test("a note file renders its body without the eight story sections", () => {
  const html = renderLayers([parseProject("photon-sensor", "---\ntitle: What a sensor sees\nlayer: photon\norder: 1\nkind: note\nexperiment: photon\n---\nA lidar fires light.")]);
  expect(html).toContain("A lidar fires light.");
  expect(html).toContain('data-host="photon"');
  expect(html).not.toContain("<h4>Trigger</h4>");
});
