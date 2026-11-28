import { test, expect } from "bun:test";
import { scanFan, LIDAR_MOUNT, CAR_NOTE } from "../src/experiments/car/model";
import { FALLBACKS } from "../src/content/fallbacks";

test("the scan fan starts at the roof-line lidar and points forward within its field of view", () => {
  const pts = scanFan(0, 400);
  expect(pts.length).toBe(400 * 3);
  for (let i = 0; i < pts.length; i += 3) {
    const dx = pts[i] - LIDAR_MOUNT[0], dy = pts[i + 1] - LIDAR_MOUNT[1];
    expect(dx).toBeGreaterThan(0); // in front of the car
    expect(Math.abs(Math.atan2(dy, dx))).toBeLessThanOrEqual((60 * Math.PI) / 180 + 1e-6); // ±60°, float32 tolerance
  }
});

test("the fan sweeps over time", () => {
  expect(scanFan(0, 50)).not.toEqual(scanFan(0.5, 50));
});

test("the car is labelled as stylised, not an official model", () => {
  expect(CAR_NOTE).toMatch(/not an official/i);
  expect(FALLBACKS.car).toMatch(/not an official/i);
});

test("the car's licence credit lives in the page credits, not under the car", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const credits = html.match(/<footer class="credits-footer[^"]*"[\s\S]*?<\/footer>/)?.[0] ?? "";
  expect(credits).toContain("Car Concept");
  expect(credits).toContain("Eric Chadwick");
  expect(credits).toContain("CC BY 4.0");
  expect(credits).toContain("https://creativecommons.org/licenses/by/4.0/");
  const src = readFileSync(new URL("../src/experiments/car/index.ts", import.meta.url), "utf8");
  expect(src).not.toContain("car-note");
});
