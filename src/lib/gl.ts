import type * as THREE from "three";

/**
 * Production tuning shared by every WebGL view.
 * three.js checks each shader for errors by reading its compile log, which forces the browser to finish compiling
 * right then: on integrated GPUs that froze the page for up to half a second per scene. Dev builds keep the check.
 */
export function tuneRenderer(renderer: THREE.WebGLRenderer): void {
  renderer.debug.checkShaderErrors = !import.meta.env?.PROD;
}

/**
 * Calls `onChange(true|false)` as `el` enters or leaves the screen, so a frame loop can sleep while nobody can see it.
 * The loader keeps a scene mounted up to a screen away; without this it kept drawing every frame off screen.
 * Returns a stop function. Without IntersectionObserver it reports visible once and never changes.
 */
export function onScreen(el: Element, onChange: (visible: boolean) => void): () => void {
  if (typeof IntersectionObserver === "undefined") { onChange(true); return () => {}; }
  const io = new IntersectionObserver((entries) => { for (const e of entries) onChange(e.isIntersecting); });
  io.observe(el);
  return () => io.disconnect();
}
