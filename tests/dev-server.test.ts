import { test, expect, afterAll } from "bun:test";
import { createServer, type ViteDevServer } from "vite";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

let server: ViteDevServer;
afterAll(async () => { await server?.close(); });

test("dev server serves prerendered content and a loadable main script", async () => {
  // Own dependency cache: sharing node_modules/.vite with a running `bun run dev` re-bundles its deps and
  // makes that server answer 504 "outdated dep" (it broke the 3D experiments in the open preview).
  server = await createServer({ configFile: new URL("../vite.config.ts", import.meta.url).pathname, cacheDir: mkdtempSync(join(tmpdir(), "sp-vite-test-")), server: { port: 4193, strictPort: true }, logLevel: "silent" });
  await server.listen();
  const html = await (await fetch("http://127.0.0.1:4193/")).text();
  expect(html).toContain('id="layer-points"');
  expect(html).toContain('nav class="gauge"');
  const src = html.match(/<script type="module" src="([^"]*main\.ts)"/)![1];
  const res = await fetch(new URL(src, "http://127.0.0.1:4193/"));
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toContain("javascript");
  expect(await res.text()).toContain("startLoader");
}, 20000);
