import type { Cloud } from "./types";

/**
 * Euclidean clustering with DBSCAN semantics (as scikit-learn): a point is core if at least `minSamples` points,
 * itself included, lie within `eps`. Clusters grow from core points; border points join the first cluster that
 * reaches them. Neighbour search uses a uniform grid with cell size `eps`. Returns an id per point, -1 for noise.
 */
export function cluster(p: Cloud, eps = 0.6, minSamples = 5): Int32Array {
  const n = p.length / 3;
  const ids = new Int32Array(n).fill(-1);
  if (n === 0) return ids;
  const cell = (v: number) => Math.floor(v / eps);
  const key = (cx: number, cy: number, cz: number) => `${cx},${cy},${cz}`;
  const grid = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const k = key(cell(p[3 * i]), cell(p[3 * i + 1]), cell(p[3 * i + 2]));
    let list = grid.get(k);
    if (!list) grid.set(k, (list = []));
    list.push(i);
  }
  const eps2 = eps * eps;
  const neighbours = (i: number): number[] => {
    const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2];
    const cx = cell(x), cy = cell(y), cz = cell(z);
    const out: number[] = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const list = grid.get(key(cx + dx, cy + dy, cz + dz));
      if (!list) continue;
      for (const j of list) {
        const ex = p[3 * j] - x, ey = p[3 * j + 1] - y, ez = p[3 * j + 2] - z;
        if (ex * ex + ey * ey + ez * ez <= eps2) out.push(j);
      }
    }
    return out;
  };

  const nb: (number[] | undefined)[] = new Array(n);
  const isCore = (i: number) => (nb[i] ??= neighbours(i)).length >= minSamples;
  let next = 0;
  for (let i = 0; i < n; i++) {
    if (ids[i] !== -1 || !isCore(i)) continue;
    const id = next++;
    ids[i] = id;
    const stack = [i];
    while (stack.length) {
      const q = stack.pop()!;
      for (const j of nb[q]!) {
        if (ids[j] !== -1) continue;
        ids[j] = id;
        if (isCore(j)) stack.push(j);
      }
    }
  }
  return ids;
}
