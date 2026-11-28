import { heightColor } from "../../lib/colormap";
import type { SerializedRun } from "./protocol";

export const STAGES = [
  { key: "1", id: "crop", label: "crop", caption: (r: SerializedRun) => `${n(r.raw)} raw → ${n(r.cropped)} points in the region ahead` },
  { key: "2", id: "voxel", label: "voxel", caption: (r: SerializedRun) => `${n(r.cropped)} → ${n(r.voxels)} voxel centroids (15 cm cubes)` },
  { key: "3", id: "ground", label: "ground", caption: (r: SerializedRun) => `${(count(r.voxels) - count(r.objects)).toLocaleString("en-US")} ground · ${n(r.objects)} everything else` },
  { key: "4", id: "cluster", label: "cluster", caption: (r: SerializedRun) => `${new Set([...r.clusterIds].filter((i) => i >= 0)).size} clusters from ${n(r.objects)} points` },
  { key: "5", id: "boxes", label: "boxes", caption: (r: SerializedRun) => `${r.boxes.length} boxes: ${summary(r)}` },
] as const;
export type StageId = (typeof STAGES)[number]["id"];

const count = (c: Float32Array) => c.length / 3;
const n = (c: Float32Array) => count(c).toLocaleString("en-US");
function summary(r: SerializedRun) {
  const c: Record<string, number> = {};
  for (const b of r.boxes) c[b.guess] = (c[b.guess] ?? 0) + 1;
  return Object.entries(c).map(([k, v]) => `${v} ${k}`).join(", ");
}

const PAPER = [0.91, 0.9, 0.88], MUTED = [0.33, 0.35, 0.38], SIGNAL = [1, 0.42, 0.24];
// Vivid, distinct cluster colours (principal: make it colourful).
const PALETTE = [[0.3, 0.75, 1], [1, 0.72, 0.2], [0.35, 0.95, 0.55], [1, 0.4, 0.62], [0.72, 0.5, 1], [0.2, 0.92, 0.88], [1, 0.52, 0.3], [0.85, 0.95, 0.3]];
const GROUND = [0.13, 0.5, 0.58];
const hz = (c: Float32Array, i: number) => heightColor(c[3 * i + 2]);

function paint(count: number, f: (i: number) => number[]) {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { const c = f(i); out[3 * i] = c[0]; out[3 * i + 1] = c[1]; out[3 * i + 2] = c[2]; }
  return out;
}

/** Positions and colours for one stage of a run. */
export function stageCloud(r: SerializedRun, id: StageId): { cloud: Float32Array; colors: Float32Array; boxes?: SerializedRun["boxes"] } {
  switch (id) {
    case "crop": return { cloud: r.cropped, colors: paint(r.cropped.length / 3, (i) => hz(r.cropped, i)) }; // coloured by height
    case "voxel": return { cloud: r.voxels, colors: paint(r.voxels.length / 3, (i) => hz(r.voxels, i)) };
    case "ground": return { cloud: r.voxels, colors: paint(r.voxels.length / 3, (i) => (r.groundMask[i] ? GROUND : hz(r.voxels, i))) };
    case "cluster": return { cloud: r.objects, colors: paint(r.objects.length / 3, (i) => (r.clusterIds[i] < 0 ? MUTED : PALETTE[r.clusterIds[i] % PALETTE.length])) };
    case "boxes": return { cloud: r.objects, colors: paint(r.objects.length / 3, (i) => (r.clusterIds[i] < 0 ? MUTED : PALETTE[r.clusterIds[i] % PALETTE.length])), boxes: r.boxes };
  }
}
