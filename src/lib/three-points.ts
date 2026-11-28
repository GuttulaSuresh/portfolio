import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { scrollFriendly } from "./scroll-friendly";
import { tuneRenderer, onScreen } from "./gl";

export interface PointsView {
  show(cloud: Float32Array, colors: Float32Array, boxes?: { lo: number[]; hi: number[] }[]): void;
  /** Draw only the first n points (for the arrival sweep). */
  setDrawCount(n: number): void;
  /** Escape hatch for scenes that animate their own colours or add objects (the arrival beam). */
  three: { scene: THREE.Scene; camera: THREE.PerspectiveCamera; draw(): void; colors(): THREE.BufferAttribute | undefined };
  dispose(): void;
}

/** A lidar-style point view: z up, looking down the road (+x) from behind the sensor. Drag to orbit, scroll or pinch to zoom. */
export interface ViewOpts {
  reducedMotion: boolean;
  quality: "high" | "low";
  /** false: fixed camera, no orbit, no loop (renders only when something changes). */
  interactive?: boolean;
  /** Slow orbit until touched. Default: on for interactive views unless reduced motion. */
  autoRotate?: boolean;
  camera?: { position: [number, number, number]; target: [number, number, number] };
  /** Called if the GPU drops the WebGL context; the caller should give up the view. */
  onLost?: () => void;
}

export function createPointsView(canvas: HTMLCanvasElement, opts: ViewOpts): PointsView {
  const interactive = opts.interactive ?? true;
  // Points are square sprites, so antialiasing buys almost nothing and costs the GPU a lot on a full-screen canvas.
  // The 1.5 cap keeps Retina screens sharp at about half the pixels of 2x.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.quality === "high" ? 1.5 : 1));
  tuneRenderer(renderer);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  camera.up.set(0, 0, 1);
  camera.position.set(...(opts.camera?.position ?? [-14, -16, 14]));
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(...(opts.camera?.target ?? [28, 0, 0]));
  controls.enabled = interactive;
  const spin = (opts.autoRotate ?? true) && interactive && !opts.reducedMotion;
  controls.autoRotate = spin;
  controls.enableDamping = spin; // damping needs a frame loop, so only spinning views get it
  controls.autoRotateSpeed = 0.35;
  controls.update();
  const unscroll = interactive ? scrollFriendly(canvas, controls) : () => {};

  const geo = new THREE.BufferGeometry();
  const mat = new THREE.PointsMaterial({ size: opts.quality === "high" ? 0.09 : 0.14, vertexColors: true, sizeAttenuation: true });
  scene.add(new THREE.Points(geo, mat));
  const boxMat = new THREE.LineBasicMaterial({ color: 0xff6a3d });
  const boxGroup = new THREE.Group();
  scene.add(boxGroup);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(() => { resize(); draw(); });
  ro.observe(canvas);

  const draw = () => renderer.render(scene, camera);
  let raf = 0;
  const loop = () => { controls.update(); draw(); raf = requestAnimationFrame(loop); };
  // Stop auto-orbit once someone grabs the scene.
  controls.addEventListener("start", () => { controls.autoRotate = false; });
  // Only views that spin or ease need a frame loop; the rest render when something changes.
  // The loop sleeps while the canvas is off screen.
  let stopWatch = () => {};
  if (spin) stopWatch = onScreen(canvas, (vis) => {
    if (vis && !raf) raf = requestAnimationFrame(loop);
    else if (!vis && raf) { cancelAnimationFrame(raf); raf = 0; }
  });
  else controls.addEventListener("change", draw);
  resize();
  const onLost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; opts.onLost?.(); };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    show(cloud, colors, boxes = []) {
      geo.setAttribute("position", new THREE.BufferAttribute(cloud, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      geo.computeBoundingSphere();
      for (const c of [...boxGroup.children]) { boxGroup.remove(c); (c as THREE.LineSegments).geometry.dispose(); }
      for (const b of boxes) {
        const size = new THREE.Vector3(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]);
        const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x, size.y, size.z));
        const line = new THREE.LineSegments(edges, boxMat);
        line.position.set((b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, (b.lo[2] + b.hi[2]) / 2);
        boxGroup.add(line);
      }
      draw();
    },
    setDrawCount(n) {
      geo.setDrawRange(0, n);
      draw();
    },
    three: { scene, camera, draw, colors: () => geo.getAttribute("color") as THREE.BufferAttribute | undefined },
    dispose() {
      stopWatch();
      cancelAnimationFrame(raf);
      canvas.removeEventListener("webglcontextlost", onLost);
      unscroll();
      ro.disconnect();
      controls.dispose();
      geo.dispose(); mat.dispose(); boxMat.dispose();
      for (const c of boxGroup.children) (c as THREE.LineSegments).geometry.dispose();
      renderer.dispose();
    },
  };
}
