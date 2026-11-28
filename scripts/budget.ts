// Builds the site into a temp folder and measures gzipped JS sizes against the spec's budgets.
// Usage: bun scripts/budget.ts
import { build } from "vite";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export interface BudgetResult { entryGz: number; chunks: { file: string; gz: number }[]; html: string; allText: string; report: string }
let cached: Promise<BudgetResult> | undefined;

export function checkBudget(): Promise<BudgetResult> {
  return (cached ??= (async () => {
    const root = fileURLToPath(new URL("..", import.meta.url));
    const outDir = mkdtempSync(join(tmpdir(), "signal-path-build-"));
    await build({ root, logLevel: "silent", build: { outDir, emptyOutDir: true } });
    const html = readFileSync(join(outDir, "index.html"), "utf8");
    const entry = html.match(/<script type="module"[^>]*src="[^"]*\/assets\/([^"]+\.js)"/)![1];
    const files = readdirSync(join(outDir, "assets")).filter((f) => f.endsWith(".js"));
    const gz = (f: string) => Bun.gzipSync(readFileSync(join(outDir, "assets", f))).length;
    const chunks = files.filter((f) => f !== entry).map((file) => ({ file, gz: gz(file) })).sort((a, b) => b.gz - a.gz);
    const entryGz = gz(entry);
    const allText = html + files.map((f) => readFileSync(join(outDir, "assets", f), "utf8")).join("\n");
    const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
    const report = [`entry ${entry}: ${kb(entryGz)} gz (budget 120 KB)`, ...chunks.map((c) => `  ${c.file}: ${kb(c.gz)} gz (budget 250 KB)`)].join("\n");
    return { entryGz, chunks, html, allText, report };
  })());
}

if (import.meta.main) console.log((await checkBudget()).report);
