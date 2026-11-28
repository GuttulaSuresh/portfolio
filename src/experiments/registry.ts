import type { Registry } from "./contract";

/** Experiment id → lazy module. Each entry becomes its own chunk. Add new experiments here. */
export const registry: Registry = {
  pipeline: () => import("./points/index"),
  sort: () => import("./sort/index"),
  arrival: () => import("./arrival/index"),
  field: () => import("./field/index"),
  photon: () => import("./photon/index"),
  divider: () => import("./divider/index"),
  stream: () => import("./stream/index"),
  graph: () => import("./graph/index"),
  rope: () => import("./rope/index"),
  pumpkin: () => import("./pumpkin/index"),
  place: () => import("./place/index"),
  car: () => import("./car/index"),
};
