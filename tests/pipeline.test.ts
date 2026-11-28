import { test, expect } from "bun:test";
import fx from "./fixtures/seed7.json";
import { crop } from "../src/pipeline/crop";
import { voxelDownsample } from "../src/pipeline/voxel";
import { groundRansac } from "../src/pipeline/ground";
import { cluster } from "../src/pipeline/cluster";
import { boundingBoxes } from "../src/pipeline/boxes";
import { run } from "../src/pipeline/run";
import { HW_FIT } from "../src/pipeline/hwfit";
import { mulberry32 } from "../src/pipeline/rng";
import type { Box } from "../src/pipeline/types";

const raw = new Float32Array(fx.raw);
const cropped = new Float32Array(fx.cropped);
const voxels = new Float32Array(fx.voxels);
const n = (c: Float32Array) => c.length / 3;
const objectsOf = (v: Float32Array, mask: ArrayLike<number>) => {
  const out: number[] = [];
  for (let i = 0; i < mask.length; i++) if (!mask[i]) out.push(v[3 * i], v[3 * i + 1], v[3 * i + 2]);
  return new Float32Array(out);
};
const iou = (a: Box, b: { lo: number[]; hi: number[] }) => {
  let inter = 1, va = 1, vb = 1;
  for (let k = 0; k < 3; k++) {
    inter *= Math.max(0, Math.min(a.hi[k], b.hi[k]) - Math.max(a.lo[k], b.lo[k]));
    va *= a.hi[k] - a.lo[k]; vb *= b.hi[k] - b.lo[k];
  }
  return inter / (va + vb - inter);
};

test("crop matches exactly", () => {
  const out = crop(raw);
  expect(n(out)).toBe(n(cropped));
  let worst = 0;
  for (let i = 0; i < out.length; i++) worst = Math.max(worst, Math.abs(out[i] - cropped[i]));
  expect(worst).toBeLessThan(1e-4);
});

test("voxel matches exactly", () => {
  const out = voxelDownsample(cropped, 0.15);
  expect(n(out)).toBe(n(voxels));
  let worst = 0;
  for (let i = 0; i < out.length; i++) worst = Math.max(worst, Math.abs(out[i] - voxels[i]));
  expect(worst).toBeLessThan(1e-3);
});

test("ground mask agrees ≥ 97 %", () => {
  const mask = groundRansac(voxels);
  let same = 0;
  for (let i = 0; i < mask.length; i++) if (mask[i] === fx.ground_mask[i]) same++;
  const agree = same / mask.length;
  console.log(`ground agreement ${(agree * 100).toFixed(2)} %`);
  expect(agree).toBeGreaterThanOrEqual(0.97);
});

const objects = objectsOf(voxels, fx.ground_mask);

test("cluster count within ±2 of fixture", () => {
  const ids = cluster(objects, 0.6, 5);
  const count = new Set([...ids].filter((i) => i >= 0)).size;
  const want = new Set(fx.cluster_ids.filter((i) => i >= 0)).size;
  console.log(`clusters ts ${count} vs python ${want}`);
  expect(Math.abs(count - want)).toBeLessThanOrEqual(2);
});

test("every fixture box with ≥ 20 points overlaps a TS box with IoU ≥ 0.5, same guess", () => {
  const boxes = boundingBoxes(objects, cluster(objects, 0.6, 5), 8);
  for (const fb of fx.boxes.filter((b) => b.points >= 20)) {
    const best = boxes.reduce((m, b) => (iou(b, fb) > iou(m, fb) ? b : m), boxes[0]);
    expect(iou(best, fb)).toBeGreaterThanOrEqual(0.5);
    expect(best.guess).toBe(fb.guess as Box["guess"]);
  }
});

test("boxes match python exactly on python's own cluster ids", () => {
  const boxes = boundingBoxes(objects, new Int32Array(fx.cluster_ids), 8);
  expect(boxes.length).toBe(fx.boxes.length);
  boxes.forEach((b, i) => {
    expect(b.id).toBe(fx.boxes[i].id);
    expect(b.points).toBe(fx.boxes[i].points);
    expect(b.guess).toBe(fx.boxes[i].guess as Box["guess"]);
    for (let k = 0; k < 3; k++) expect(Math.abs(b.lo[k] - fx.boxes[i].lo[k])).toBeLessThan(2e-3);
  });
});

test("HW_FIT equals fixture hw_fit", () => {
  expect(HW_FIT as unknown).toEqual(fx.hw_fit);
});

test("run reports five timed stages with python's counts in and out of crop and voxel", () => {
  const r = run(raw);
  expect(r.stages.map((s) => s.name)).toEqual(["crop", "voxel", "ground", "cluster", "boxes"]);
  expect(r.stages[0]).toMatchObject({ pointsIn: 71953, pointsOut: 69434 });
  expect(r.stages[1]).toMatchObject({ pointsIn: 69434, pointsOut: 23822 });
  for (const s of r.stages) expect(s.ms).toBeGreaterThanOrEqual(0);
  expect(r.boxes.length).toBeGreaterThan(15);
});

test("empty input does not throw", () => {
  const r = run(new Float32Array(0));
  expect(r.boxes).toEqual([]);
  expect(groundRansac(new Float32Array(6)).length).toBe(2);
});

test("mulberry32 is deterministic and in [0,1)", () => {
  const a = mulberry32(7), b = mulberry32(7);
  for (let i = 0; i < 1000; i++) { const x = a(); expect(x).toBe(b()); expect(x >= 0 && x < 1).toBe(true); }
});
