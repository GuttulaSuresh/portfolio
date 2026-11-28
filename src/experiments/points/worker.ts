/// <reference lib="webworker" />
import { generateScan } from "../../pipeline/scene";
import { run } from "../../pipeline/run";
import { serializeRun, type Req } from "./protocol";

// Casts a scene and runs the pipeline off the main thread, so scrolling never stutters.
self.onmessage = (e: MessageEvent<Req & { seed: number }>) => {
  const { runId, quality, seed } = e.data;
  const scan = generateScan(quality === "high" ? { seed } : { seed, cols: 600, rows: 32 });
  run(scan.points); // warm-up pass so the timed pass isn't measuring the JIT
  const result = run(scan.points);
  const { msg, transfer } = serializeRun(runId, scan.points, scan.intensity, result);
  (self as unknown as Worker).postMessage(msg, transfer);
};
