import { test, expect } from "bun:test";
import { checkBudget } from "../scripts/budget";

// Builds the site into a temp folder and checks the spec's JS budgets.
test("entry ≤ 120 KB gz and every lazy chunk ≤ 250 KB gz", async () => {
  const r = await checkBudget();
  console.log(r.report);
  expect(r.entryGz).toBeLessThanOrEqual(120 * 1024);
  for (const c of r.chunks) expect(c.gz).toBeLessThanOrEqual(250 * 1024);
}, 60000);

test("built page has SEO basics", async () => {
  const r = await checkBudget();
  for (const s of ['<meta name="description"', 'property="og:title"', 'property="og:image"', '<link rel="canonical"', '<html lang="en"']) expect(r.html).toContain(s);
}, 60000);

test("no runtime request leaves the site except github-place", async () => {
  const r = await checkBudget();
  const hosts = new Set([...r.allText.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1].toLowerCase()));
  const allowed = ["guttulasuresh--117b3d40dbcc11f182981607ee4eb77e.web.val.run", "github.com", "www.linkedin.com", "www.w3.org", "guttulasuresh.github.io", "creativecommons.org"]; // links, not requests
  // links (github, linkedin) are navigation, not requests; w3.org is the SVG namespace.
  expect([...hosts].filter((h) => !allowed.includes(h) && !h.endsWith("threejs.org"))).toEqual([]);
}, 60000);
