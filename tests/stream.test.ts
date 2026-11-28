import { test, expect } from "bun:test";
import { createStream, cropKeep, toCm } from "../src/experiments/stream/sim";
import { voxelIndex } from "../src/experiments/divider/math";

const pts: [number, number, number][] = [[1.95, -3.3, 0], [100, 0, 1], [10, 20, 1], [12.34, 5.6, 2.1], [0.2, 0, 0], [30, -14.9, 4.9]];

test("crop matches lidar-prep's region in centimetres", () => {
  expect(cropKeep([195, -330, 0])).toBe(true);
  expect(cropKeep([10000, 0, 100])).toBe(false); // beyond 80 m
  expect(cropKeep([1000, 2000, 100])).toBe(false); // outside ±15 m
  expect(cropKeep([20, 0, 0])).toBe(false); // closer than 0.5 m
});

test("one point per clock, out one clock later, with the hardware voxel index", () => {
  const s = createStream(pts);
  const outs = [];
  for (let i = 0; i < pts.length + 1; i++) { const o = s.tick(); if (o) outs.push(o); }
  expect(outs.length).toBe(pts.length); // latency 1: last one leaves on the extra tick
  expect(s.cycles).toBe(pts.length + 1);
  outs.forEach((o, i) => {
    const cm = toCm(pts[i]);
    expect(o.keep).toBe(cropKeep(cm));
    expect(o.voxel).toEqual([voxelIndex(cm[0]), voxelIndex(cm[1]), voxelIndex(cm[2])]);
  });
  expect(s.kept + s.dropped).toBe(pts.length);
});

test("the first tick only fills the register (nothing out yet)", () => {
  const s = createStream(pts);
  expect(s.tick()).toBeNull();
  expect(s.inFlight()).not.toBeNull();
});
