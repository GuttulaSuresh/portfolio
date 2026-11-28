import { test, expect } from "bun:test";
import { syntheticTree, layout, step, branchColors } from "../src/experiments/graph/data";

test("no real paths", () => {
  const t = syntheticTree(1);
  for (const n of t.nodes) expect(n.name).not.toMatch(/\/Users|~|Library/);
});

test("tree is connected", () => {
  const t = syntheticTree(2, 400);
  expect(t.nodes.length).toBe(400);
  expect(t.links.length).toBe(399);
  const adj = new Map<number, number[]>();
  for (const [a, b] of t.links) { adj.set(a, [...(adj.get(a) ?? []), b]); adj.set(b, [...(adj.get(b) ?? []), a]); }
  const seen = new Set([0]); const q = [0];
  while (q.length) for (const n of adj.get(q.pop()!) ?? []) if (!seen.has(n)) { seen.add(n); q.push(n); }
  expect(seen.size).toBe(400);
});

test("deterministic for a seed", () => {
  expect(syntheticTree(5)).toEqual(syntheticTree(5));
  expect(syntheticTree(5)).not.toEqual(syntheticTree(6));
});

test("folders are bigger than or equal to the sum of their children", () => {
  const t = syntheticTree(3, 200);
  for (const n of t.nodes) {
    const kids = t.links.filter(([p]) => p === n.id).map(([, c]) => t.nodes[c].size);
    if (kids.length) expect(n.size).toBeGreaterThanOrEqual(kids.reduce((a, b) => a + b, 0));
  }
});

test("layout cools down and stops", () => {
  const t = syntheticTree(4, 300);
  const l = layout(t, 7);
  let steps = 0;
  while (step(l) && steps < 2000) steps++;
  expect(steps).toBeLessThan(2000);
  for (const v of l.x) expect(Number.isFinite(v)).toBe(true);
});

test("layout is 3D: nodes spread along z as well as x and y", () => {
  const l = layout(syntheticTree(4, 300), 7);
  while (step(l));
  const spread = (a: Float64Array) => Math.max(...a) - Math.min(...a);
  expect(spread(l.z)).toBeGreaterThan(0.3 * spread(l.x));
  for (const v of l.z) expect(Number.isFinite(v)).toBe(true);
});

test("each top-level branch has one colour, and branches differ", () => {
  const t = syntheticTree(9, 300), c = branchColors(t);
  const parent = new Map(t.links.map(([p, ch]) => [ch, p]));
  const topOf = (i: number) => { while (parent.get(i)! > 0) i = parent.get(i)!; return i; };
  const hue = (i: number) => { const r = c[3 * i], g = c[3 * i + 1], b = c[3 * i + 2], m = Math.max(r, g, b); return [r / m, g / m, b / m].map((x) => x.toFixed(2)).join(); };
  const byTop = new Map<number, Set<string>>();
  for (let i = 1; i < t.nodes.length; i++) { const k = topOf(i); byTop.set(k, (byTop.get(k) ?? new Set()).add(hue(i))); }
  for (const s of byTop.values()) expect(s.size).toBe(1);
  expect(new Set([...byTop.values()].map((s) => [...s][0])).size).toBeGreaterThan(Math.min(byTop.size, 8) - 1);
});

test("fitRadius frames the bulk of the graph, not its farthest outlier", async () => {
  const { fitRadius } = await import("../src/experiments/graph/data");
  const n = 100, x = new Float64Array(n), y = new Float64Array(n), z = new Float64Array(n);
  for (let i = 0; i < n; i++) x[i] = i < 95 ? 50 : 400; // 95 nodes near 50, five outliers at 400
  const r = fitRadius(x, y, z, 0.9);
  expect(r).toBeLessThan(60);
  expect(r).toBeGreaterThan(40);
});

test("labelTargets picks the root and every top-level folder, with readable sizes", async () => {
  const { syntheticTree, labelTargets } = await import("../src/experiments/graph/data");
  const t = syntheticTree(11, 400);
  const labels = labelTargets(t);
  const topFolders = t.nodes.filter((n) => n.depth === 1 && n.folder).length;
  expect(labels.length).toBe(1 + topFolders);
  expect(labels[0]).toMatchObject({ id: 0, text: expect.stringContaining("computer") });
  for (const l of labels.slice(1)) expect(l.text).toMatch(/\/ · \d+(\.\d)? (KB|MB|GB)$/);
});

test("top-level folder names are unique, like on a real disk", async () => {
  const { syntheticTree } = await import("../src/experiments/graph/data");
  for (const seed of [11, 3, 7]) {
    const names = syntheticTree(seed, 400).nodes.filter((n) => n.depth === 1 && n.folder).map((n) => n.name);
    expect(new Set(names).size).toBe(names.length);
  }
});

test("nodeRadius grows with size across a wide range", async () => {
  const { nodeRadius } = await import("../src/experiments/graph/data");
  const small = nodeRadius(10, 10, 1e7), mid = nodeRadius(1e4, 10, 1e7), big = nodeRadius(1e7, 10, 1e7);
  expect(small).toBeLessThan(mid);
  expect(mid).toBeLessThan(big);
  expect(big / small).toBeGreaterThan(5);
});

test("placeLabelBoxes keeps every label inside the box and apart", async () => {
  const { placeLabelBoxes } = await import("../src/experiments/graph/data");
  const boxes = [{ x: 500, y: 100, w: 120, h: 22 }, { x: 505, y: 104, w: 120, h: 22 }, { x: 1300, y: -40, w: 120, h: 22 }, { x: -50, y: 900, w: 120, h: 22 }];
  const out = placeLabelBoxes(boxes, 1000, 600);
  for (const b of out) { expect(b.x).toBeGreaterThanOrEqual(0); expect(b.y).toBeGreaterThanOrEqual(0); expect(b.x + b.w).toBeLessThanOrEqual(1000); expect(b.y + b.h).toBeLessThanOrEqual(600); }
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = out[i], c = out[j];
    expect(a.x + a.w <= c.x || c.x + c.w <= a.x || a.y + a.h <= c.y || c.y + c.h <= a.y).toBe(true);
  }
});

test("systemPanel reports totals that match the synthetic tree and marks itself as sample", async () => {
  const { syntheticTree, systemPanel } = await import("../src/experiments/graph/data");
  const t = syntheticTree(11, 400);
  const p = systemPanel(t);
  expect(p.files + p.folders + 1).toBe(400);
  expect(p.used).toBe(t.nodes[0].size);
  expect(p.free).toBeGreaterThan(0);
  expect(p.machine.note).toMatch(/sample/i);
  expect(p.largest.name.length).toBeGreaterThan(0);
});
