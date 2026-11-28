import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { contrastRatio } from "../src/lib/contrast";

const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
const token = (name: string) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];

test("tokens define signal colour", () => {
  expect(css).toContain("--signal:");
  expect(css).toContain("--ink:");
});

test("paper on ink meets WCAG AA", () => {
  expect(contrastRatio(token("paper")!, token("ink")!)).toBeGreaterThanOrEqual(4.5);
});

test("muted and signal on ink meet WCAG AA", () => {
  expect(contrastRatio(token("muted")!, token("ink")!)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(token("signal")!, token("ink")!)).toBeGreaterThanOrEqual(4.5);
});

test("contrastRatio known values", () => {
  expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
  expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1, 5);
});

test("the opening highlights GitHub and LinkedIn right under the name", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const hero = html.slice(html.indexOf('<header class="arrival'), html.indexOf("</header>"));
  const links = hero.match(/<nav class="hero-links"[\s\S]*?<\/nav>/)?.[0] ?? "";
  expect(links).toContain('href="https://github.com/GuttulaSuresh"');
  expect(links).toContain('href="https://www.linkedin.com/in/suresh-guttula"');
  expect(links.match(/target="_blank" rel="noopener"/g)?.length).toBe(2);
  expect(hero.indexOf("hero-links")).toBeLessThan(hero.indexOf('class="lede"'));
});
