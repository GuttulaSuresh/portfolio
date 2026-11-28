import { test, expect } from "bun:test";
import { heightColor } from "../src/lib/colormap";

test("heightColor runs blue (low) to red (high) and stays in range", () => {
  const low = heightColor(-0.5), high = heightColor(5);
  expect(low[2]).toBeGreaterThan(low[0]); // blue-ish at the bottom
  expect(high[0]).toBeGreaterThan(high[2]); // red-ish at the top
  for (let z = -2; z <= 8; z += 0.25) for (const v of heightColor(z)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
});

test("heightColor changes with height (not one flat colour)", () => {
  expect(heightColor(0)).not.toEqual(heightColor(1.5));
});
