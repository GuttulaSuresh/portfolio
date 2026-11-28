import { voxelIndex } from "../divider/math";

// The lidar-prep FPGA front end, one point per clock: a point enters, and one clock later it leaves
// with its crop decision (keep) and its 15 cm voxel index per axis. Coordinates are signed 16-bit centimetres.
export type Cm = [number, number, number];
export interface Out { cm: Cm; keep: boolean; voxel: [number, number, number] }

export const toCm = (p: readonly number[]): Cm => [Math.round(p[0] * 100), Math.round(p[1] * 100), Math.round(p[2] * 100)];
/** lidar-prep crop: 0.5–80 m ahead, ±15 m wide, −1 to 5 m high. */
export const cropKeep = ([x, y, z]: Cm) => x >= 50 && x <= 8000 && y >= -1500 && y <= 1500 && z >= -100 && z <= 500;

export function createStream(points: readonly (readonly number[])[]) {
  let next = 0;
  let reg: Out | null = null; // the pipeline register: what's inside the hardware this clock
  const s = {
    cycles: 0, kept: 0, dropped: 0,
    remaining: () => points.length - next,
    inFlight: () => reg,
    /** One clock edge: the point in the register leaves, the next point enters. Returns what left (or null). */
    tick(): Out | null {
      s.cycles++;
      const out = reg;
      if (out) out.keep ? s.kept++ : s.dropped++;
      if (next < points.length) {
        const cm = toCm(points[next++]);
        reg = { cm, keep: cropKeep(cm), voxel: [voxelIndex(cm[0]), voxelIndex(cm[1]), voxelIndex(cm[2])] };
      } else reg = null;
      return out;
    },
  };
  return s;
}
