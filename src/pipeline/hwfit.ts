// Copied verbatim from lidar-prep's pipeline.py HW_FIT: which class of hardware each stage suits,
// judged from the shape of the work (vendor-neutral, not a benchmark).
export const HW_FIT = {
  crop: ["streaming logic (FPGA)", "per-point compares, streams at line rate, no memory reuse"],
  voxel: ["streaming logic (FPGA)", "fixed-point binning plus hashing, a regular streaming pattern"],
  ground: ["parallel accelerator (FPGA / DSP / GPU)", "many plane hypotheses scored in parallel over the same points"],
  cluster: ["CPU", "irregular neighbour searches, data-dependent memory access"],
  boxes: ["CPU", "tiny, branchy, per-object work"],
} as const satisfies Record<string, readonly [string, string]>;
