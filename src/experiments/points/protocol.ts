import type { Box, PipelineResult, Stage } from "../../pipeline/types";

export interface Req { runId: number; quality: "high" | "low" }

/** What the worker sends back. Typed arrays are transferred, not copied. */
export interface SerializedRun {
  runId: number;
  raw: Float32Array;
  intensity: Float32Array;
  cropped: Float32Array;
  voxels: Float32Array;
  groundMask: Uint8Array;
  objects: Float32Array;
  clusterIds: Int32Array;
  boxes: Box[];
  stages: Stage[];
}

export function serializeRun(runId: number, raw: Float32Array, intensity: Float32Array, r: PipelineResult) {
  const msg: SerializedRun = {
    runId, raw, intensity, cropped: r.cropped, voxels: r.voxels, groundMask: r.groundMask,
    objects: r.objects, clusterIds: r.clusterIds, boxes: r.boxes, stages: r.stages,
  };
  const transfer = [raw, intensity, r.cropped, r.voxels, r.groundMask, r.objects, r.clusterIds].map((a) => a.buffer as ArrayBuffer);
  return { msg, transfer: [...new Set(transfer)] };
}

export const deserializeRun = (msg: SerializedRun): SerializedRun => msg;

/** Hands out increasing run ids; only the newest one is accepted, so a slow old run never overwrites a newer one. */
export function latestOnly() {
  let latest = 0;
  return { next: () => ++latest, accept: (runId: number) => runId === latest };
}
