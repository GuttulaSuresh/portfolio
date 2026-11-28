import { defineConfig, type Plugin } from "vite";
import { prerender, CONTENT_DIR } from "./scripts/prerender";

// Injects the Markdown content into index.html, in dev and in build. Editing a content file reloads the page.
function content(): Plugin {
  return {
    name: "signal-path-content",
    transformIndexHtml: { order: "pre", handler: (html) => prerender(html) },
    configureServer(server) {
      server.watcher.add(CONTENT_DIR);
      server.watcher.on("all", (_e, file) => {
        if (file.startsWith(CONTENT_DIR)) server.ws.send({ type: "full-reload" });
      });
    },
  };
}

export default defineConfig({
  // GitHub Pages serves this at /portfolio/; the deploy workflow builds with BASE=/portfolio/.
  base: process.env.BASE ?? "/",
  plugins: [content()],
  server: { host: "127.0.0.1", port: 5173 },
  // Pre-bundle Three.js at startup. Otherwise Vite discovers it lazily, re-bundles mid-session and
  // serves 504 "outdated dep" to an open page, which made the 3D experiments silently fall back.
  optimizeDeps: { include: ["three", "three/examples/jsm/controls/OrbitControls.js", "three/examples/jsm/environments/RoomEnvironment.js", "three/examples/jsm/loaders/GLTFLoader.js", "three/examples/jsm/libs/meshopt_decoder.module.js"] },
  build: { target: "es2022" },
});
