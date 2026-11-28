/** Flat xyz triples, metres, vehicle frame (x forward, z up). */
export type Cloud = Float32Array;
export type Guess = "structure" | "truck" | "car" | "pole" | "person" | "object";
export interface Box { id: number; lo: number[]; hi: number[]; points: number; guess: Guess }
export interface Stage { name: "crop" | "voxel" | "ground" | "cluster" | "boxes"; ms: number; pointsIn: number; pointsOut: number }
export interface PipelineResult {
  cropped: Cloud;
  voxels: Cloud;
  groundMask: Uint8Array; // over voxels
  clusterIds: Int32Array; // over non-ground voxels, -1 = noise
  objects: Cloud; // non-ground voxels
  boxes: Box[];
  stages: Stage[];
}
