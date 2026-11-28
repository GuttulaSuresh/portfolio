import { mulberry32 } from "../../pipeline/rng";

// A made-up computer: generic folder and file names only. Never real paths.
const FOLDERS = ["projects", "photos", "music", "docs", "src", "notes", "videos", "downloads", "apps", "archive", "drafts", "data", "models", "sketches", "backups", "fonts"];
const FILES = ["readme.md", "notes.txt", "photo.jpg", "clip.mov", "track.m4a", "main.ts", "index.html", "data.csv", "model.bin", "draft.md", "scan.json", "build.log", "icon.png", "paper.pdf", "song.mp3", "sketch.svg"];

export interface GNode { id: number; name: string; size: number; depth: number; folder: boolean }
export interface Tree { nodes: GNode[]; links: [number, number][] }

/** A random folder tree; folder sizes are the sum of their children, like a disk. */
export function syntheticTree(seed: number, count = 400): Tree {
  const r = mulberry32(seed);
  const pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const nodes: GNode[] = [{ id: 0, name: "computer", size: 0, depth: 0, folder: true }];
  const links: [number, number][] = [];
  const folders = [0];
  const usedNames = new Map<number, Set<string>>(); // folder names already taken under each parent
  for (let id = 1; id < count; id++) {
    // Prefer recent folders so the tree gets depth, but keep some breadth near the root.
    const parent = r() < 0.25 ? folders[Math.floor(r() * Math.min(folders.length, 6))] : folders[Math.max(0, folders.length - 1 - Math.floor(r() * 8))];
    const depth = nodes[parent].depth + 1;
    const taken = usedNames.get(parent) ?? new Set<string>();
    const free = FOLDERS.filter((x) => !taken.has(x));
    const folder = depth < 5 && r() < 0.28 && free.length > 0; // sibling folders never share a name
    const name = folder ? pick(free) : pick(FILES);
    if (folder) { taken.add(name); usedNames.set(parent, taken); }
    nodes.push({ id, name, size: folder ? 0 : Math.round(10 ** (1 + r() * 5)), depth, folder });
    links.push([parent, id]);
    if (folder) folders.push(id);
  }
  for (let i = links.length - 1; i >= 0; i--) nodes[links[i][0]].size += nodes[links[i][1]].size;
  return { nodes, links };
}

export interface Layout { tree: Tree; x: Float64Array; y: Float64Array; z: Float64Array; vx: Float64Array; vy: Float64Array; vz: Float64Array; heat: number }

export function layout(tree: Tree, seed = 1): Layout {
  const r = mulberry32(seed), n = tree.nodes.length;
  const x = new Float64Array(n), y = new Float64Array(n), z = new Float64Array(n);
  // Start on shells by depth, at random points on a sphere, so the graph settles in 3D.
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, c = 2 * r() - 1, s = Math.sqrt(1 - c * c), d = 20 + tree.nodes[i].depth * 60;
    x[i] = Math.cos(a) * s * d; y[i] = Math.sin(a) * s * d; z[i] = c * d;
  }
  return { tree, x, y, z, vx: new Float64Array(n), vy: new Float64Array(n), vz: new Float64Array(n), heat: 1 };
}

/** One 3D force step (repulsion, springs on links, gentle pull to centre). Returns false once it has cooled. */
export function step(l: Layout): boolean {
  const { x, y, z, vx, vy, vz } = l, n = x.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const dx = x[i] - x[j], dy = y[i] - y[j], dz = z[i] - z[j], d2 = dx * dx + dy * dy + dz * dz + 0.01;
    if (d2 > 90000) continue;
    const f = 900 / d2;
    vx[i] += dx * f; vy[i] += dy * f; vz[i] += dz * f; vx[j] -= dx * f; vy[j] -= dy * f; vz[j] -= dz * f;
  }
  for (const [a, b] of l.tree.links) {
    const dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a], d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.01;
    const f = (d - 28) * 0.04;
    vx[a] += (dx / d) * f; vy[a] += (dy / d) * f; vz[a] += (dz / d) * f; vx[b] -= (dx / d) * f; vy[b] -= (dy / d) * f; vz[b] -= (dz / d) * f;
  }
  for (let i = 0; i < n; i++) {
    vx[i] -= x[i] * 0.002; vy[i] -= y[i] * 0.002; vz[i] -= z[i] * 0.002;
    x[i] += vx[i] * l.heat; y[i] += vy[i] * l.heat; z[i] += vz[i] * l.heat;
    vx[i] *= 0.6; vy[i] *= 0.6; vz[i] *= 0.6;
  }
  l.heat *= 0.985;
  return l.heat > 0.02;
}

// One hue per top-level folder, so each branch of the disk reads as its own colour family.
const BRANCH_HUES: [number, number, number][] = [
  [1.0, 0.42, 0.24], [0.2, 0.8, 1.0], [1.0, 0.3, 0.62], [0.5, 0.95, 0.3],
  [1.0, 0.8, 0.2], [0.62, 0.45, 1.0], [0.25, 0.95, 0.75], [1.0, 0.45, 0.45],
];

/** RGB (0..1) per node: root white, every node in a top-level branch shares that branch's hue; files a touch dimmer than folders. */
export function branchColors(tree: Tree): Float32Array {
  const n = tree.nodes.length, parent = new Int32Array(n).fill(-1);
  for (const [p, c] of tree.links) parent[c] = p;
  const branch = new Int32Array(n).fill(-1);
  let next = 0;
  const top = new Map<number, number>();
  for (let i = 1; i < n; i++) {
    let a = i;
    while (parent[a] > 0) a = parent[a]; // climb to the child of the root
    if (!top.has(a)) top.set(a, next++);
    branch[i] = top.get(a)!;
  }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = i === 0 ? [1, 1, 1] : BRANCH_HUES[branch[i] % BRANCH_HUES.length];
    const k = tree.nodes[i].folder ? 1 : 0.72;
    out[3 * i] = c[0] * k; out[3 * i + 1] = c[1] * k; out[3 * i + 2] = c[2] * k;
  }
  return out;
}

/** Radius that holds the given share of nodes (e.g. 0.9), so a few far outliers don't shrink the whole view. */
export function fitRadius(x: ArrayLike<number>, y: ArrayLike<number>, z: ArrayLike<number>, share = 0.9): number {
  const r = Array.from({ length: x.length }, (_, i) => Math.hypot(x[i], y[i], z[i])).sort((a, b) => a - b);
  return Math.max(1, r[Math.min(r.length - 1, Math.floor(share * (r.length - 1)))] ?? 1);
}

export const humanSize = (kb: number) => (kb > 1e6 ? `${(kb / 1e6).toFixed(1)} GB` : kb > 1e3 ? `${(kb / 1e3).toFixed(1)} MB` : `${Math.round(kb)} KB`);

/** Nodes that get an on-screen label: the root, then every top-level folder (name and size). */
export function labelTargets(tree: Tree): { id: number; text: string }[] {
  return [
    { id: 0, text: `${tree.nodes[0].name} · ${humanSize(tree.nodes[0].size)}` },
    ...tree.nodes.filter((n) => n.depth === 1 && n.folder).map((n) => ({ id: n.id, text: `${n.name}/ · ${humanSize(n.size)}` })),
  ];
}

/** Dot radius by disk use, on a log scale so tiny files and huge folders both stay visible. */
export function nodeRadius(size: number, minSize: number, maxSize: number): number {
  const lo = Math.log10(Math.max(1, minSize)), hi = Math.log10(Math.max(minSize + 1, maxSize));
  const t = Math.min(1, Math.max(0, (Math.log10(Math.max(1, size)) - lo) / (hi - lo)));
  return 1.6 + 16 * t * t;
}

export interface LabelBox { x: number; y: number; w: number; h: number }
/** Keeps labels inside a w×h box and pushes overlapping ones apart (top to bottom). */
export function placeLabelBoxes(boxes: LabelBox[], w: number, h: number): LabelBox[] {
  const clamp = (b: LabelBox) => ({ ...b, x: Math.min(Math.max(0, b.x), w - b.w), y: Math.min(Math.max(0, b.y), h - b.h) });
  const order = boxes.map((b, i) => ({ b: clamp(b), i })).sort((a, c) => a.b.y - c.b.y);
  const placed: LabelBox[] = [];
  for (const o of order) {
    let b = o.b;
    for (let guard = 0; guard < 60; guard++) {
      const hit = placed.find((p) => !(b.x + b.w <= p.x || p.x + p.w <= b.x || b.y + b.h <= p.y || p.y + p.h <= b.y));
      if (!hit) break;
      b = { ...b, y: hit.y + hit.h + 2 };
      if (b.y + b.h > h) b = { ...b, y: 0, x: Math.min(w - b.w, b.x + b.w + 4) };
    }
    placed.push(b);
    o.b = b;
  }
  const out = new Array<LabelBox>(boxes.length);
  for (const o of order) out[o.i] = o.b;
  return out;
}

/** The system panel shown beside the graph: a stand-in machine plus totals computed from the synthetic tree. */
export function systemPanel(tree: Tree) {
  const folders = tree.nodes.filter((n) => n.folder && n.id !== 0).length;
  const files = tree.nodes.filter((n) => !n.folder).length;
  const used = tree.nodes[0].size; // KB
  const diskTotal = 500e6; // a 500 GB disk, in KB
  const largest = tree.nodes.filter((n) => n.depth === 1 && n.folder).sort((a, b) => b.size - a.size)[0];
  return {
    machine: { cpu: "8-core processor", gpu: "integrated + discrete graphics", memory: "32 GB", os: "macOS", note: "sample machine, not a real disk" },
    files, folders, used, free: diskTotal - used, diskTotal,
    largest: { name: `${largest.name}/`, size: largest.size },
  };
}
