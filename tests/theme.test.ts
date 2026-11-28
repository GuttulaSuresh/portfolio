import { GlobalRegistrator } from "@happy-dom/global-registrator";
GlobalRegistrator.register();
import { test, expect, afterAll } from "bun:test";
import { readFileSync } from "node:fs";
import { contrastRatio } from "../src/lib/contrast";
import { applyTheme, initThemeToggle } from "../src/shell/theme";
afterAll(() => GlobalRegistrator.unregister());

const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
const block = (sel: string) => css.slice(css.indexOf(sel), css.indexOf("}", css.indexOf(sel)));
const tok = (b: string, n: string) => b.match(new RegExp(`--${n}:\\s*(#[0-9a-fA-F]{6})`))![1];

test("the page is light by default", () => {
  const root = block(":root {");
  const bg = tok(root, "ink"), fg = tok(root, "paper");
  expect(contrastRatio(bg, "#ffffff")).toBeLessThan(1.15); // near-white background
  expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(7); // body text: AAA
  expect(contrastRatio(tok(root, "muted"), bg)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(tok(root, "signal"), bg)).toBeGreaterThanOrEqual(4.5);
});

test("demo panels stay dark with readable text", () => {
  const panel = block(".panel {");
  expect(contrastRatio(tok(panel, "ink"), "#000000")).toBeLessThan(1.3);
  expect(contrastRatio(tok(panel, "paper"), tok(panel, "ink"))).toBeGreaterThanOrEqual(7);
  expect(contrastRatio(tok(panel, "muted"), tok(panel, "ink"))).toBeGreaterThanOrEqual(4.5);
});

test("dark theme option keeps AA contrast", () => {
  const dark = block(':root[data-theme="dark"] {');
  expect(contrastRatio(tok(dark, "paper"), tok(dark, "ink"))).toBeGreaterThanOrEqual(7);
  expect(contrastRatio(tok(dark, "muted"), tok(dark, "ink"))).toBeGreaterThanOrEqual(4.5);
});

test("the theme toggle switches and remembers", () => {
  document.body.innerHTML = `<button class="theme-toggle" type="button"></button>`;
  const btn = document.querySelector<HTMLButtonElement>(".theme-toggle")!;
  initThemeToggle(btn);
  expect(document.documentElement.dataset.theme ?? "light").toBe("light");
  btn.click();
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(localStorage.getItem("theme")).toBe("dark");
  expect(btn.getAttribute("aria-pressed")).toBe("true");
  btn.click();
  expect(document.documentElement.dataset.theme).toBe("light");
});

test("applyTheme survives storage that throws", () => {
  const orig = Storage.prototype.setItem;
  Storage.prototype.setItem = () => { throw new Error("blocked"); };
  expect(() => applyTheme("dark")).not.toThrow();
  Storage.prototype.setItem = orig;
});
