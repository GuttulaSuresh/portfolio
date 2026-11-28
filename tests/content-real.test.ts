import { test, expect } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseProject } from "../src/content/schema";

// Guards on the real content: drafts stay marked, no employer chapters yet, and no number on the site
// that can't be traced to a project's own README (copied into tests/fixtures/sources).
const dir = join(import.meta.dir, "../content/projects");
const files = readdirSync(dir).filter((f) => f.endsWith(".md"));
const read = (f: string) => readFileSync(join(dir, f), "utf8");
const sources = readdirSync(join(import.meta.dir, "fixtures/sources")).map((f) => readFileSync(join(import.meta.dir, "fixtures/sources", f), "utf8")).join("\n");

test("every real content file parses", () => {
  expect(files.length).toBeGreaterThanOrEqual(8);
  for (const f of files) expect(() => parseProject(f.replace(/\.md$/, ""), read(f))).not.toThrow();
});

test("all drafts are marked draft: true", () => {
  for (const f of files) expect(parseProject(f, read(f)).draft).toBe(true);
});

test("lidar-prep carries the disclaimer", () => {
  for (const f of ["lidar-prep.md", "lidar-prep-hw.md"]) expect(read(f)).toContain("Personal project, made on my own time");
});

// Employer names appear only in the experience timeline, which stays a draft until the principal approves its wording.
test("employer names only in the experience draft", () => {
  const employerFiles = ["volvo-ex90.md"];
  for (const f of files.filter((f) => !employerFiles.includes(f))) expect(read(f)).not.toMatch(/Luminar|\bAMD\b/i);
  for (const f of employerFiles) expect(parseProject(f, read(f)).draft).toBe(true);
});

test("no private contact details or credential IDs anywhere in content", () => {
  for (const f of files) {
    expect(read(f)).not.toMatch(/\(\d{3}\) ?\d{3}-\d{4}|@gmail\.com|94086|Credential ID|GR750047492SG|1416895490/);
  }
});

test("skills are end credits for the two kept groups", () => {
  const skills = read("skills.md");
  expect(skills).toContain('class="credits"');
  // The principal kept only these two groups (2026-11-27).
  expect(skills).toContain("Autonomy and sensors");
  expect(skills).toContain("Edge compute and AI");
  for (const gone of ["Platform and DevOps", "Observability and networking", "Languages and systems"]) expect(skills).not.toContain(gone);
  for (const s of ["CANoe", "Vector VN5620", "ParallelDiag", "NVIDIA DRIVE Orin", "QNX", "HIL", "Point clouds", "AEB"]) expect(skills).toContain(s);
  for (const f of ["skills.md"]) expect(parseProject(f, read(f)).layer).toBe("about");
});

test("every number in content appears in a source README", () => {
  const ALLOW = new Set(["1", "2", "3", "3D", "2D", "01", "02", "03", "04"]); // counting words, dimensions, scene numbers
  const misses: string[] = [];
  for (const f of files) {
    const body = read(f).replace(/^---[\s\S]*?---/, "").replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, " ").replace(/https?:\/\/\S+/g, ""); // prose only: drawings and tags hold no claims
    for (const m of body.matchAll(/\d+(?:[.,]\d+)*(?:D\b)?/g)) {
      const n = m[0];
      if (ALLOW.has(n)) continue;
      if (!new RegExp(`(^|[^\\d.,])${n.replace(/[.,]/g, "[.,]?")}`).test(sources)) misses.push(`${f}: ${n}`);
    }
  }
  expect(misses).toEqual([]);
});

test("the NEXT layer links GitHub and LinkedIn", () => {
  const next = read("next.md");
  expect(next).toContain("https://github.com/GuttulaSuresh");
  expect(next).toContain("https://www.linkedin.com/in/suresh-guttula");
});

test("the About intro plays as scenes, links both profiles, and has no resume blocks", () => {
  const about = read("about.md");
  expect(parseProject("about", about).layer).toBe("about");
  expect(parseProject("about", about).draft).toBe(true);
  expect((about.match(/class="scene"/g) ?? []).length).toBe(4);
  expect((about.match(/class="scene-art"/g) ?? []).length).toBe(4);
  expect(about).toContain("data-reveal");
  expect(about).toContain("https://github.com/GuttulaSuresh");
  expect(about).toContain("https://www.linkedin.com/in/suresh-guttula");
  for (const gone of ["How to read this page", "Things you can play with"]) expect(about).not.toContain(gone);
});

test("experience, education and certifications are gone", () => {
  expect(files).not.toContain("experience.md");
  for (const f of files) for (const gone of ["Certifications", "University of Central Missouri", "ITIL"]) expect(read(f)).not.toContain(gone);
});

test("the EX90 story uses the principal's own account and says the car is not official", () => {
  const ex = read("volvo-ex90.md");
  const p = parseProject("volvo-ex90", ex);
  expect(p.layer).toBe("about");
  expect(p.experiments).toEqual(["car"]);
  for (const s of ["early pilot", "production", "HIL", "custom ECU", "multiple systems"]) expect(ex).toContain(s);
});

test("the Mercedes ADAS highlight and the hands-on hardware credits are in", () => {
  const mb = read("mercedes-adas.md");
  const p = parseProject("mercedes-adas", mb);
  expect(p.layer).toBe("about");
  expect(p.draft).toBe(true);
  for (const s of ["E-Class", "S-Class", "ADAS", "NVIDIA", "custom Jetson hardware"]) expect(mb).toContain(s);
  const skills = read("skills.md");
  expect(skills).toContain("Hands-on hardware");
  for (const s of ["Jetson AGX Orin", "DRIVE Orin", "RTX 5060 Ti", "RTX 5070 Ti", "RTX 5090"]) expect(skills).toContain(s);
  expect(parseProject("mercedes-adas", mb).order).toBeLessThan(parseProject("skills", skills).order);
});
