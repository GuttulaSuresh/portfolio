import { GlobalRegistrator } from "@happy-dom/global-registrator";
GlobalRegistrator.register();
import { test, expect, afterAll } from "bun:test";
import place, { PLACE_SVG, PLACE_TAP, FALLBACK } from "../src/experiments/place/index";
afterAll(() => GlobalRegistrator.unregister());

test("place links the live canvas to its tap endpoint", async () => {
  document.body.innerHTML = `<div id="h"></div>`;
  const el = document.getElementById("h")!;
  await place.mount(el, { reducedMotion: false, quality: "high" });
  expect(el.querySelector("a")!.getAttribute("href")).toBe(PLACE_TAP);
  expect(el.querySelector("img")!.getAttribute("src")).toBe(PLACE_SVG);
  expect(el.querySelector("img")!.getAttribute("loading")).toBe("lazy");
  place.unmount();
});

test("place falls back on error", async () => {
  document.body.innerHTML = `<div id="h"></div>`;
  const el = document.getElementById("h")!;
  await place.mount(el, { reducedMotion: false, quality: "high" });
  el.querySelector("img")!.dispatchEvent(new Event("error"));
  expect(el.querySelector("img")!.getAttribute("src")).toBe(FALLBACK);
  expect(el.textContent).toContain("offline preview");
  place.unmount();
});

test("an image error after unmount does not throw", async () => {
  document.body.innerHTML = `<div id="h"></div>`;
  const el = document.getElementById("h")!;
  await place.mount(el, { reducedMotion: false, quality: "high" });
  const img = el.querySelector("img")!;
  place.unmount();
  expect(() => img.dispatchEvent(new Event("error"))).not.toThrow();
});

// Review fix 4: the canvas only paints when the browser sends click coordinates.
test("place image is an ismap and opens in a new tab", async () => {
  document.body.innerHTML = `<div id="h"></div>`;
  const el = document.getElementById("h")!;
  await place.mount(el, { reducedMotion: false, quality: "high" });
  expect(el.querySelector("img")!.hasAttribute("ismap")).toBe(true);
  expect(el.querySelector("a")!.getAttribute("target")).toBe("_blank");
  expect(el.querySelector("a")!.getAttribute("rel")).toContain("noopener");
  place.unmount();
});
