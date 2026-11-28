import { GlobalRegistrator } from "@happy-dom/global-registrator";
GlobalRegistrator.register();
import { test, expect, afterAll } from "bun:test";
import { voxelIndex, steps, checkAll, BIAS, MAGIC, SHIFT, OFFSET } from "../src/experiments/divider/math";
import divider from "../src/experiments/divider/index";
afterAll(() => GlobalRegistrator.unregister());

test("constants are lidar-prep's", () => {
  expect([BIAS, MAGIC, SHIFT, OFFSET]).toEqual([15 * 2185, 69906, 20, 2185]);
});

test("exact for all 65,536 inputs", () => {
  for (let v = -32768; v <= 32767; v++) if (voxelIndex(v) !== Math.floor(v / 15)) throw new Error(`mismatch at ${v}`);
  expect(checkAll()).toEqual({ checked: 65536, exact: 65536 });
});

test("steps end at voxelIndex", () => {
  for (const v of [-32768, -16, -15, -1, 0, 14, 15, 149, 32767]) {
    const s = steps(v);
    expect(s.map((x) => x.label)).toEqual(["add bias", "multiply", "shift right 20", "remove offset"]);
    expect(s.at(-1)!.value).toBe(voxelIndex(v));
  }
});

test("the product needs more than 32 bits, so the maths must not use JS 32-bit shifts", () => {
  expect(steps(32767)[1].value).toBeGreaterThan(2 ** 32);
  expect(voxelIndex(32767)).toBe(2184);
});

test("UI shows the live exhaustive check and the README resource table", async () => {
  document.body.innerHTML = `<div id="h"></div>`;
  const el = document.getElementById("h")!;
  await divider.mount(el, { reducedMotion: true, quality: "high" });
  expect(el.textContent).toContain("65,536 / 65,536 exact");
  for (const s of ["26 LUT4", "85 carry", "41 flip-flops", "3 of 156 DSP", "93.3 MHz", "synthesis + place-and-route estimate, not a board"]) expect(el.textContent).toContain(s);
  const input = el.querySelector<HTMLInputElement>("input[type=number]")!;
  input.value = "-1"; input.dispatchEvent(new Event("input", { bubbles: true }));
  expect(el.querySelector(".div-result")!.textContent).toContain("-1");
  input.value = "99999"; input.dispatchEvent(new Event("input", { bubbles: true }));
  expect(el.querySelector(".div-result")!.textContent).toContain("2184"); // clamped to 32767
  divider.unmount();
});

test("the steps render as a connected datapath ending in an output tile, with stat tiles", async () => {
  document.body.innerHTML = `<div id="h"></div>`;
  const el = document.getElementById("h")!;
  await divider.mount(el, { reducedMotion: true, quality: "high" });
  expect(el.querySelectorAll(".dp-stage").length).toBe(4);
  expect(el.querySelector(".dp-out")!.textContent).toContain("9");
  expect(el.querySelectorAll(".stat").length).toBe(5);
  divider.unmount();
});
