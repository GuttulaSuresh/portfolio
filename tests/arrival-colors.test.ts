import { test, expect } from "bun:test";
import { generateScan } from "../src/pipeline/scene";
import { arrivalColors } from "../src/experiments/arrival/colors";
import { columnOrderIndex, reorder3, columnOrder } from "../src/experiments/arrival/reveal";

const scan = generateScan({ cols: 300, rows: 20 });
const kinds = scan.boxes.map((b) => b.kind);
const c = arrivalColors(scan.points, scan.labels, kinds);
const rgb = (i: number) => [c[3 * i], c[3 * i + 1], c[3 * i + 2]];

test("every colour is a valid 0..1 value, one per point", () => {
  expect(c.length).toBe(scan.points.length);
  for (const v of c) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
});

test("different objects get different hues, and objects are brighter than the road", () => {
  const firstOf = new Map<number, number>();
  scan.labels.forEach((l, i) => { if (l > 0 && kinds[l - 1] !== "wall" && !firstOf.has(l)) firstOf.set(l, i); });
  const hues = new Set([...firstOf.values()].map((i) => { const [r, g, b] = rgb(i); const m = Math.max(r, g, b); return `${(r / m).toFixed(1)},${(g / m).toFixed(1)},${(b / m).toFixed(1)}`; }));
  expect(hues.size).toBeGreaterThanOrEqual(Math.min(firstOf.size, 6));
  const bright = (i: number) => Math.max(...rgb(i));
  const ground = scan.labels.findIndex((l) => l === 0);
  expect(bright([...firstOf.values()][0])).toBeGreaterThan(bright(ground));
});

test("colours stay attached to their points after the sweep reorder", () => {
  const order = columnOrderIndex(scan.points);
  const pts = reorder3(scan.points, order), cols = reorder3(c, order);
  expect(pts).toEqual(columnOrder(scan.points));
  const j = 123, s = order[j];
  expect([cols[3 * j], cols[3 * j + 1], cols[3 * j + 2]]).toEqual(rgb(s));
});
