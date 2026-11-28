import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Experiment, MountOptions } from "../contract";
import { scrollFriendly } from "../../lib/scroll-friendly";
import { tuneRenderer, onScreen } from "../../lib/gl";
import { scanFan } from "./model";
import { contactShadow, beam } from "./build";
import { loadCar, lidarPod } from "./load";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

let dispose: (() => void) | undefined;
let root: HTMLElement | undefined;

const STILL = `${import.meta.env?.BASE_URL ?? "/"}img/car-still.webp`;

/** Phones get a still picture and a button; the 3D scene and its 1.9 MB model load only when tapped. */
const tapToLoad = () => (window.innerWidth || 1024) < 720;

const exp: Experiment = {
  mount(el, opts) {
    root = el;
    if (!tapToLoad()) return start(el, opts);
    // Return at once so the loader isn't left waiting on a tap that may never come.
    el.innerHTML = `<div class="car"><div class="pts-stage car-stage car-poster panel" style="background-image:url('${STILL}')">
      <button type="button" class="car-load mono">Tap to load the 3D car <span>(1.9 MB)</span></button></div></div>`;
    el.querySelector<HTMLButtonElement>(".car-load")!.addEventListener("click", () => {
      start(el, opts).catch(() => opts.onFail?.());
    }, { once: true });
  },
  unmount() { dispose?.(); if (root) root.innerHTML = ""; dispose = root = undefined; },
};
export default exp;

async function start(el: HTMLElement, opts: MountOptions): Promise<void> {
  {
    el.innerHTML =`<div class="car"><div class="pts-stage car-stage panel"><canvas class="pts-canvas" aria-label="A rotatable 3D car with a lidar on the roof. Drag to turn it."></canvas></div></div>`;
    const canvas = el.querySelector("canvas")!;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: opts.quality === "high", alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, opts.quality === "high" ? 2 : 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    tuneRenderer(renderer);
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; // studio reflections, no image files
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
    camera.up.set(0, 0, 1);
    camera.position.set(8.6, -7.4, 3.1); // low front three-quarter view, so the roof lidar faces you
    scene.add(new THREE.HemisphereLight(0xdfe6ee, 0x0b0d10, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(4, -6, 8);
    const rim = new THREE.DirectionalLight(0xff9a6b, 0.8); // warm rim light from behind
    rim.position.set(-6, 5, 3);
    scene.add(key, rim);
    const grid = new THREE.GridHelper(60, 60, 0x232a31, 0x161b20);
    grid.rotation.x = Math.PI / 2;
    scene.add(grid);

    const { car, mount } = await loadCar(`${import.meta.env.BASE_URL}models/car.glb`);
    if (!el.isConnected) { pmrem.dispose(); renderer.dispose(); return; } // scrolled away while the model downloaded
    scene.add(contactShadow(), car, lidarPod(mount), beam(mount));
    const fanGeo = new THREE.BufferGeometry();
    fanGeo.setAttribute("position", new THREE.BufferAttribute(scanFan(0, opts.quality === "high" ? 1800 : 900, mount), 3));
    const fan = new THREE.Points(fanGeo, new THREE.PointsMaterial({ color: 0xff7a4d, size: 0.06, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(fan);
    // Compile every shader in the background (parallel compile where the GPU supports it) before the first frame,
    // so the page keeps scrolling while the car gets ready instead of freezing on the first render.
    await renderer.compileAsync(scene, camera);
    if (!el.isConnected) { pmrem.dispose(); renderer.dispose(); return; }

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0.6, 0, 0.85);
    controls.autoRotate = !opts.reducedMotion;
    controls.autoRotateSpeed = 0.8;
    controls.enableDamping = !opts.reducedMotion;
    controls.maxPolarAngle = Math.PI * 0.49; // stay above the road
    controls.update();
    const unscroll = scrollFriendly(canvas, controls);

    const size = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.zoom = Math.min(1, camera.aspect / 1.1); // pull back on narrow screens so the whole car fits
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(() => { size(); renderer.render(scene, camera); });
    ro.observe(canvas);
    size();

    let raf = 0;
    const t0 = performance.now();
    const frame = () => {
      (fanGeo.attributes.position as THREE.BufferAttribute).copyArray(scanFan((performance.now() - t0) / 1000, fanGeo.attributes.position.count, mount));
      fanGeo.attributes.position.needsUpdate = true;
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    let stopWatch = () => {};
    if (opts.reducedMotion) { controls.addEventListener("change", () => renderer.render(scene, camera)); renderer.render(scene, camera); }
    else stopWatch = onScreen(canvas, (vis) => { // the scan keeps sweeping on screen and sleeps off it
      if (vis && !raf) raf = requestAnimationFrame(frame);
      else if (!vis && raf) { cancelAnimationFrame(raf); raf = 0; }
    });
    const onLost = (e: Event) => { e.preventDefault(); stopWatch(); cancelAnimationFrame(raf); raf = 0; opts.onFail?.(); };
    canvas.addEventListener("webglcontextlost", onLost);

    dispose = () => {
      stopWatch();
      cancelAnimationFrame(raf);
      canvas.removeEventListener("webglcontextlost", onLost);
      unscroll(); ro.disconnect(); controls.dispose();
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); });
      pmrem.dispose();
      renderer.dispose();
    };
  }
}
