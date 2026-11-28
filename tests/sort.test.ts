import { GlobalRegistrator } from "@happy-dom/global-registrator";
GlobalRegistrator.register();
import { test, expect, afterAll } from "bun:test";
import { BINS, initial, reduce, answerBin } from "../src/experiments/sort/state";
import sortExp from "../src/experiments/sort/index";
import { HW_FIT } from "../src/pipeline/hwfit";
import { parseProject, renderLayers } from "../src/content/schema";
afterAll(() => GlobalRegistrator.unregister());

test("three bins with README labels", () => {
  expect(BINS.map((b) => b.label)).toEqual(["streaming logic (FPGA)", "parallel accelerator (FPGA / DSP / GPU)", "CPU"]);
});

test("each stage's answer bin is the README class", () => {
  for (const [stage, [cls]] of Object.entries(HW_FIT)) expect(BINS.find((b) => b.id === answerBin(stage as any))!.label).toBe(cls);
});

test("place and reset", () => {
  let s = reduce(initial(), { type: "place", stage: "voxel", bin: "cpu" });
  expect(s.placed.voxel).toBe("cpu");
  s = reduce(s, { type: "reset" });
  expect(s.placed.voxel).toBeUndefined();
});

test("every bin explains what that hardware is and what it's best for", () => {
  const el = mountClean();
  for (const b of BINS) {
    expect(b.about.length).toBeGreaterThan(40);
    expect(el.querySelector(`[data-bin="${b.id}"] .bin-about`)!.textContent).toContain(b.bestFor);
  }
  sortExp.unmount();
});

const mountFresh = () => {
  document.body.innerHTML = `<div id="h"></div>`;
  const el = document.getElementById("h")!;
  sortExp.mount(el, { reducedMotion: true, quality: "high" });
  return el;
};
// State now survives remounts (review fix 5), so each test starts from "start over".
const mountClean = () => { const el = mountFresh(); el.querySelector<HTMLButtonElement>(".sort-reset")!.click(); return el; };

test("all my calls show from the start, with no reveal buttons", () => {
  const el = mountClean();
  for (const [stage, [cls, why]] of Object.entries(HW_FIT)) {
    const li = el.querySelector(`[data-call="${stage}"]`)!;
    expect(li.textContent).toContain(cls);
    expect(li.textContent).toContain(why);
  }
  expect(el.querySelector("[data-reveal], .sort-reveal-all")).toBeNull();
  sortExp.unmount();
});

test("no score in state or DOM", () => {
  const el = mountClean();
  expect(el.textContent!).not.toMatch(/\b(score|correct|wrong|right)\b|points:|\d+\s*\/\s*5/i);
  expect(Object.keys(initial())).not.toContain("score");
  sortExp.unmount();
});

test("keyboard: Tab to a stage chip, 1/2/3 places it and the comparison appears", () => {
  const el = mountClean();
  const chip = el.querySelector<HTMLElement>('[data-chip="ground"]')!;
  expect(chip.tabIndex).toBe(0);
  chip.focus();
  chip.dispatchEvent(new KeyboardEvent("keydown", { key: "3", bubbles: true }));
  expect(el.querySelector('[data-bin="cpu"] [data-chip="ground"]')).not.toBeNull();
  expect(el.querySelector('[data-call="ground"]')!.textContent).toContain("You put it in CPU");
  sortExp.unmount();
});

test("a project can host several experiments", () => {
  const md = `---\ntitle: X\nlayer: points\norder: 1\nexperiment: [pipeline, sort]\n---\n` +
    ["Trigger", "Question", "Why it was interesting", "Approach", "Tech and architecture", "Challenges", "Discoveries", "Next"].map((h) => `## ${h}\nx`).join("\n");
  const html = renderLayers([parseProject("x", md)]);
  expect(html).toContain('data-host="pipeline"');
  expect(html).toContain('data-host="sort"');
});

// Review fix 5: a tab switch or scroll-away must not wipe the visitor's placements.
test("placements survive unmount and remount", () => {
  const el = mountClean();
  const chip = el.querySelector<HTMLElement>('[data-chip="voxel"]')!;
  chip.dispatchEvent(new KeyboardEvent("keydown", { key: "1", bubbles: true }));
  sortExp.unmount();
  const again = mountFresh();
  expect(again.querySelector('[data-bin="streaming"] [data-chip="voxel"]')).not.toBeNull();
  expect(again.querySelector('[data-call="voxel"]')!.textContent).toContain("same as me");
  again.querySelector<HTMLButtonElement>(".sort-reset")!.click();
  sortExp.unmount();
});
