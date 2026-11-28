import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { parseProject, renderLayers, STORY_KEYS } from "../src/content/schema";

const ok = readFileSync(new URL("./fixtures/project-ok.md", import.meta.url), "utf8");
const bad = readFileSync(new URL("./fixtures/project-bad-layer.md", import.meta.url), "utf8");

test("parseProject accepts valid file", () => {
  const p = parseProject("demo", ok);
  expect(p.layer).toBe("points");
  expect(Object.keys(p.sections)).toEqual([...STORY_KEYS]);
  expect(p.experiment).toBe("pipeline");
});

test("parseProject rejects unknown layer", () => {
  expect(() => parseProject("bad", bad)).toThrow(/layer/);
});

test("parseProject rejects missing heading", () => {
  expect(() => parseProject("x", ok.replace("## Challenges\nc\n", ""))).toThrow(/Challenges/);
});

test("prerendered html contains all eight headings per project", () => {
  const html = renderLayers([parseProject("demo", ok)]);
  const article = html.match(/<article[\s\S]*?<\/article>/)![0];
  expect(article.match(/<h4/g)!.length).toBe(8);
  expect(article).toContain('data-experiment="pipeline"');
  expect(html).toContain('id="layer-points"');
});

test("drafts are tracked in the data but no badge is shown on the page", () => {
  const html = renderLayers([parseProject("demo", ok)]);
  expect(html).toContain('data-draft="true"');
  expect(html).not.toContain("draft-badge");
  expect(html).not.toMatch(/>draft</);
});

test("projects are ordered by order within a layer", () => {
  const a = parseProject("a", ok.replace("order: 1", "order: 2").replace("title: Demo", "title: Second"));
  const b = parseProject("b", ok.replace("title: Demo", "title: First"));
  const html = renderLayers([a, b]);
  expect(html.indexOf("First")).toBeLessThan(html.indexOf("Second"));
});

test("layer headings are numbered and described", () => {
  const html = renderLayers([]);
  expect(html).toContain('<h2 class="layer-title"><span class="mono">01</span> Photon <span class="layer-blurb">the sensor</span></h2>');
  expect(html).toContain('<span class="mono">06</span> Next');
});

test("articles carry their kind for layout", () => {
  const html = renderLayers([parseProject("demo", ok)]);
  expect(html).toContain('data-kind="story"');
});

// Review fix 3: every experiment host carries a real static fallback in the prerendered HTML.
test("each experiment host prerenders a static fallback", () => {
  const html = renderLayers([parseProject("demo", ok)]);
  const hostHtml = html.match(/<div class="exp-host" data-host="pipeline">([\s\S]*?)<\/div>/)![1];
  expect(hostHtml).toContain('class="exp-static"');
  expect(hostHtml).toContain("284.1");
});

test("the loader's fallback test uses real markup", async () => {
  const { Window } = await import("happy-dom"); // a private DOM, so no globals leak into other test files
  const doc = new Window().document;
  doc.body.innerHTML = renderLayers([parseProject("demo", ok)]);
  expect(doc.querySelector('[data-host="pipeline"] > .exp-static')).not.toBeNull();
});

// The page opens with an introduction before any project.
test("an About layer comes first, numbered 00", () => {
  const html = renderLayers([]);
  expect(html.indexOf('id="layer-about"')).toBeLessThan(html.indexOf('id="layer-photon"'));
  expect(html).toContain('<h2 class="layer-title"><span class="mono">00</span> About <span class="layer-blurb">start here</span></h2>');
});

// Simpler project cards: a one-line hook and three short columns up front, the full eight-part story folded away.
test("story projects lead with a compact summary and fold the full story", () => {
  const html = renderLayers([parseProject("demo", ok)]);
  const article = html.match(/<article[\s\S]*?<\/article>/)![0];
  expect(article).toContain('class="summary"');
  expect(article).toContain('<p class="hook">');
  for (const k of ["Engineering approach", "Technology stack", "Outcome and learnings"]) expect(article).toContain(k);
  expect(article).toMatch(/<details class="full-story">\s*<summary>Read the full project<\/summary>/);
  expect(article.match(/<h4/g)!.length).toBe(8); // all eight parts are still in the page
});

test("placeholder parts are left out of the summary", () => {
  const md = ok.replace("## Discoveries\nd", "## Discoveries\n(your words)");
  const html = renderLayers([parseProject("demo", md)]);
  const summary = html.match(/<div class="summary">[\s\S]*?<\/div>\s*<details/)![0];
  expect(summary).not.toContain("Outcome and learnings");
});

test("projects can show a gallery of screenshots", () => {
  const md = ok.replace("draft: true", 'draft: true\nimages:\n  - src: img/health/overview.jpg\n    alt: Overview tab with synthetic sample data');
  const html = renderLayers([parseProject("demo", md)]);
  expect(html).toContain('<figure class="gallery">');
  expect(html).toContain('src="img/health/overview.jpg"');
  expect(html).toContain('alt="Overview tab with synthetic sample data"');
  expect(html).toContain('loading="lazy"');
});

test("About, Photon and Points render as colour bands", () => {
  const html = renderLayers([]);
  for (const l of ["about", "photon", "points", "silicon", "system", "surface"]) expect(html).toMatch(new RegExp(`id="layer-${l}" class="layer panel cinema"`));
  for (const l of ["next"]) expect(html).toContain(`id="layer-${l}" class="layer"`);
});

// Numbered projects, an index after the intro, and a "next project" link at the end of each one.
const proj = (slug: string, layer: string, order: number, extra = "") =>
  parseProject(slug, ok.replace("layer: points", `layer: ${layer}`).replace("order: 1", `order: ${order}`).replace("title: Demo", `title: ${slug}`).replace("draft: true", `draft: true${extra}`));

test("projects show their number, and parts show which part they are", () => {
  const html = renderLayers([proj("a", "points", 1, '\nproject: "03"\npart: 2 of 3\nsummary: One line.')]);
  expect(html).toContain('<p class="project-no mono">Project 03 · part 2 of 3</p>');
});

test("an index of numbered projects follows the intro, one card per project, parts merged", () => {
  const intro = parseProject("about", "---\ntitle: Hi\nlayer: about\norder: 1\nkind: note\n---\nhello");
  const html = renderLayers([
    intro,
    proj("x", "about", 2, '\nproject: "01"\nsummary: First thing.'),
    proj("p1", "photon", 1, '\nproject: "02"\nproject_title: Big one\npart: 1 of 2\nsummary: Second thing.'),
    proj("p2", "points", 1, '\nproject: "02"\npart: 2 of 2\nsummary: Second thing, part two.'),
  ]);
  const index = html.match(/<nav class="project-index"[\s\S]*?<\/nav>/)![0];
  expect(html.indexOf("project-index")).toBeGreaterThan(html.indexOf('id="about"'));
  expect((index.match(/class="pi-card"/g) ?? []).length).toBe(2);
  expect(index).toContain('href="#x"');
  expect(index).toContain('href="#p1"');
  expect(index).toContain("Big one");
  expect(index).toContain("First thing.");
});

test("each project ends with a link to the next one, and the last one has none", () => {
  const html = renderLayers([proj("x", "about", 2, '\nproject: "01"\nsummary: s'), proj("y", "system", 1, '\nproject: "02"\nsummary: s')]);
  const x = html.match(/<article id="x"[\s\S]*?<\/article>/)![0];
  const y = html.match(/<article id="y"[\s\S]*?<\/article>/)![0];
  expect(x).toMatch(/<a class="next-project" href="#y">[\s\S]*Project 02[\s\S]*<\/a>/);
  expect(y).not.toContain("next-project");
});

test("sections use the portfolio labels, with My contribution only when stated", () => {
  const plain = renderLayers([proj("x", "points", 1)]);
  for (const k of ["Overview", "Objective", "Technical challenge", "Engineering approach", "Technology stack", "Outcome and learnings"]) expect(plain).toContain(k);
  expect(plain).not.toContain("My contribution");
  const withC = renderLayers([proj("x", "points", 1, "\ncontribution: I owned the platform work.")]);
  expect(withC).toContain("My contribution");
  expect(withC).toContain("I owned the platform work.");
});

test("a next link never repeats a name (part titled like its project)", () => {
  const html = renderLayers([proj("a", "photon", 1, '\nproject: "03"\nproject_title: lidar-prep\npart: 1 of 2\nsummary: s'), parseProject("lidar-prep", ok.replace("title: Demo", "title: lidar-prep").replace("draft: true", 'draft: true\nproject: "03"\nproject_title: lidar-prep\npart: 2 of 2\nsummary: s'))]);
  expect(html).not.toContain("lidar-prep: lidar-prep");
});
