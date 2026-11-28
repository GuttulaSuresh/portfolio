// Turns content/projects/*.md into the page: fills index.html's <!--GAUGE--> and <!--CONTENT--> markers.
// Used by the Vite plugin in vite.config.ts for both `bun run dev` and `bun run build`.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseProject, renderGauge, renderLayers } from "../src/content/schema";

export const CONTENT_DIR = fileURLToPath(new URL("../content/projects", import.meta.url));

export function prerender(template: string, dir = CONTENT_DIR): string {
  if (!template.includes("<!--CONTENT-->")) throw new Error("index.html is missing <!--CONTENT-->");
  const projects = readdirSync(dir).filter((f) => f.endsWith(".md"))
    .map((f) => parseProject(f.replace(/\.md$/, ""), readFileSync(join(dir, f), "utf8")));
  return template.replace("<!--GAUGE-->", renderGauge()).replace("<!--CONTENT-->", renderLayers(projects));
}
