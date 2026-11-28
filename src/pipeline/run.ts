import type { Cloud, PipelineResult, Stage } from "./types";
import { crop } from "./crop";
import { voxelDownsample } from "./voxel";
import { groundRansac } from "./ground";
import { cluster } from "./cluster";
import { boundingBoxes } from "./boxes";

const now = () => performance.now();

/** Every stage of lidar-prep's chain, each timed on its own. */
export function run(points: Cloud, voxelSize = 0.15): PipelineResult {
  const stages: Stage[] = [];
  const n = (c: Cloud) => c.length / 3;

  let t = now();
  const cropped = crop(points);
  stages.push({ name: "crop", ms: now() - t, pointsIn: n(points), pointsOut: n(cropped) });

  t = now();
  const voxels = voxelDownsample(cropped, voxelSize);
  stages.push({ name: "voxel", ms: now() - t, pointsIn: n(cropped), pointsOut: n(voxels) });

  t = now();
  const groundMask = groundRansac(voxels);
  const objList: number[] = [];
  for (let i = 0; i < groundMask.length; i++) if (!groundMask[i]) objList.push(voxels[3 * i], voxels[3 * i + 1], voxels[3 * i + 2]);
  const objects = new Float32Array(objList);
  stages.push({ name: "ground", ms: now() - t, pointsIn: n(voxels), pointsOut: n(objects) });

  t = now();
  const clusterIds = cluster(objects);
  stages.push({ name: "cluster", ms: now() - t, pointsIn: n(objects), pointsOut: new Set([...clusterIds].filter((i) => i >= 0)).size });

  t = now();
  const boxes = boundingBoxes(objects, clusterIds);
  stages.push({ name: "boxes", ms: now() - t, pointsIn: stages[3].pointsOut, pointsOut: boxes.length });

  return { cropped, voxels, groundMask, clusterIds, objects, boxes, stages };
}
