import { GlobalRegistrator } from "@happy-dom/global-registrator";
GlobalRegistrator.register();
import { test, expect, afterAll } from "bun:test";
import { latestOnly, serializeRun, deserializeRun } from "../src/experiments/points/protocol";
import { renderBars, REFERENCE_RUN } from "../src/experiments/points/bars";
import { generateScan } from "../src/pipeline/scene";
import { run } from "../src/pipeline/run";
afterAll(() => GlobalRegistrator.unregister());

test("stale run results are ignored", () => {
  const l = latestOnly();
  const a = l.next(), b = l.next();
  expect(l.accept(a)).toBe(false);
  expect(l.accept(b)).toBe(true);
});

test("serialized run round-trips counts", () => {
  const scan = generateScan({ cols: 300, rows: 16 });
  const r = run(scan.points);
  const { msg, transfer } = serializeRun(7, scan.points, scan.intensity, r);
  expect(transfer.length).toBeGreaterThan(0);
  const back = deserializeRun(msg);
  expect(back.runId).toBe(7);
  expect(back.raw.length).toBe(scan.points.length);
  expect(back.voxels.length).toBe(r.voxels.length);
  expect(back.stages).toEqual(r.stages);
  expect(back.boxes).toEqual(r.boxes);
});

test("bars label shows device and point count", () => {
  const el = document.createElement("div");
  const stages = ["crop", "voxel", "ground", "cluster", "boxes"].map((name, i) => ({ name, ms: i + 1, pointsIn: 1, pointsOut: 1 })) as any;
  renderBars(el, stages, 71955);
  expect(el.textContent).toContain("your device, 71,955 points");
  expect(el.textContent).toContain("reference run, Intel i9, NumPy");
  expect(el.textContent).toContain("100 ms frame budget");
  expect(el.querySelectorAll("[data-stage]").length).toBe(10);
});

test("reference run uses the lidar-prep README numbers", () => {
  expect(REFERENCE_RUN.map((s) => s.ms)).toEqual([2.1, 95.4, 42.0, 142.0, 2.5]);
});

test("live numbers are shown as measured, never rescaled", () => {
  const el = document.createElement("div");
  const stages = ["crop", "voxel", "ground", "cluster", "boxes"].map((name) => ({ name, ms: 3.25, pointsIn: 1, pointsOut: 1 })) as any;
  renderBars(el, stages, 10);
  expect(el.textContent).toContain("16.3 ms"); // 5 × 3.25 total, rounded to 0.1
});

test("reference total shows the README's 284.1 ms, not the sum of rounded stages", () => {
  const el = document.createElement("div");
  renderBars(el, [{ name: "crop", ms: 1, pointsIn: 1, pointsOut: 1 }] as any, 1);
  expect(el.querySelector(".bar-ref .bar-label")!.textContent).toContain("284.1 ms");
});
