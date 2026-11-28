import { GlobalRegistrator } from "@happy-dom/global-registrator";
GlobalRegistrator.register();
import { test, expect, afterAll } from "bun:test";
import { activeLayer, mountGauge } from "../src/shell/gauge";
import { renderGauge, renderLayers } from "../src/content/schema";
afterAll(() => GlobalRegistrator.unregister());

const tops = [0, 900, 1800, 2700, 3600, 4500];

test("activeLayer is 0 at the top of the page", () => {
  expect(activeLayer(tops, 0, 1000)).toBe(0);
});

test("activeLayer switches once a section top crosses the 40% line", () => {
  expect(activeLayer(tops, 1800 - 400 - 1, 1000)).toBe(1);
  expect(activeLayer(tops, 1800 - 400 + 1, 1000)).toBe(2);
});

test("activeLayer clamps to the last section at the bottom", () => {
  expect(activeLayer(tops, 99999, 1000)).toBe(5);
});

test("gauge links are anchors", () => {
  document.body.innerHTML = renderGauge();
  const links = [...document.querySelectorAll("nav.gauge a")];
  expect(links.length).toBe(7);
  expect(links.map((a) => a.getAttribute("href"))).toEqual(
    ["#layer-about", "#layer-photon", "#layer-points", "#layer-silicon", "#layer-system", "#layer-surface", "#layer-next"]);
});

test("mountGauge marks the active layer and cleans up", () => {
  document.body.innerHTML = renderGauge() + renderLayers([]);
  const nav = document.querySelector<HTMLElement>("nav.gauge")!;
  const sections = [...document.querySelectorAll<HTMLElement>("section.layer")];
  const stop = mountGauge(nav, sections);
  expect(nav.querySelectorAll('[aria-current="true"]').length).toBe(1);
  stop();
});
