import * as THREE from "three";
import type { Experiment } from "../contract";
import { generateScan, SENSOR_HEIGHT } from "../../pipeline/scene";
import { createPointsView, type PointsView } from "../../lib/three-points";
import { columnOrderIndex, reorder3, runReveal } from "./reveal";
import { arrivalColors } from "./colors";
import { idleAim, mixColors, rate, updateGlow } from "./beam";
import { onScreen } from "../../lib/gl";

let view: PointsView | undefined;
let root: HTMLElement | undefined;
let stopped = false;
let cleanup: (() => void) | undefined;

const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n)}`);

// The opening: a lidar sweep paints the street out of points, left to right.
// Then the visitor steers the laser: points light up in their object colours where the beam passes, and fade behind it.
const exp: Experiment = {
  mount(el, opts) {
    root = el; stopped = false;
    el.innerHTML = `<canvas class="arrival-canvas" aria-hidden="true"></canvas>
      <p class="beam-hud mono" aria-hidden="true"><span class="beam-dot"></span><span class="beam-text">scanning…</span></p>`;
    const canvas = el.querySelector("canvas")!, hudText = el.querySelector<HTMLElement>(".beam-text")!;
    view = createPointsView(canvas, {
      ...opts, interactive: false,
      camera: { position: [-7, 0, 5.2], target: [30, 0, 0.6] },
    });
    const scan = generateScan(opts.quality === "high" ? { cols: 900, rows: 48 } : { cols: 500, rows: 28 });
    // Colour each point by what it hit, like a clustering result: one vivid hue per object.
    const order = columnOrderIndex(scan.points);
    const pts = reorder3(scan.points, order);
    const base = reorder3(arrivalColors(scan.points, scan.labels, scan.boxes.map((b) => b.kind)), order);
    const colors = base.slice();
    const n = pts.length / 3;
    view.show(pts, colors);
    view.setDrawCount(0);

    const reveal = runReveal(n, (k) => { if (!stopped) view?.setDrawCount(k); }, { reducedMotion: opts.reducedMotion });
    if (opts.reducedMotion) { hudText.textContent = "lidar scan · 1 frame"; return; } // still, fully coloured scene

    const { scene, camera, draw, colors: colorAttr } = view.three;
    const glow = new Float32Array(n), sx = new Float32Array(n), sy = new Float32Array(n);
    let w = 0, h = 0;
    const project = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      camera.updateMatrixWorld();
      const v = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        v.set(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]).project(camera);
        const behind = v.z > 1;
        sx[i] = behind ? -1e6 : ((v.x + 1) / 2) * w;
        sy[i] = behind ? -1e6 : ((1 - v.y) / 2) * h;
      }
    };

    // The laser itself: a faint line from the sensor to the point the beam is on.
    const beamGeo = new THREE.BufferGeometry();
    const beamPos = new Float32Array([0, 0, SENSOR_HEIGHT, 0, 0, SENSOR_HEIGHT]);
    beamGeo.setAttribute("position", new THREE.BufferAttribute(beamPos, 3));
    const beamMat = new THREE.LineBasicMaterial({ color: 0xff6a3d, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending });
    const beam = new THREE.Line(beamGeo, beamMat);
    beam.visible = false;
    scene.add(beam);

    // Aim: the visitor's pointer over the hero, or an automatic sweep when nobody is steering.
    const host = el.closest<HTMLElement>(".arrival") ?? el;
    let aim: [number, number] | undefined, lastSteer = -1e9;
    const onPointer = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      aim = [e.clientX - r.left, e.clientY - r.top];
      lastSteer = performance.now();
    };
    const onLeave = () => { lastSteer = -1e9; };
    host.addEventListener("pointermove", onPointer);
    host.addEventListener("pointerdown", onPointer);
    host.addEventListener("pointerleave", onLeave);

    let raf = 0, last = 0, pps = 0, hudAt = 0, ready = false;
    // Touch screens have no hover pointer, and a drag scrolls the page, so a tap is how you aim.
    const touch = !!window.matchMedia?.("(hover: none)").matches;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!ready) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      const steering = now - lastSteer < 2500 && aim;
      const [ax, ay] = steering ? aim! : idleAim(now / 1000, w, h);
      const radius = Math.max(45, w * 0.045);
      const lit = updateGlow(glow, sx, sy, ax, ay, radius, dt);
      mixColors(colors, base, glow);
      const attr = colorAttr();
      if (attr) attr.needsUpdate = true;
      // Point the laser at the nearest point to the aim.
      let best = -1, bd = radius * radius;
      for (let i = 0; i < n; i++) { const dx = sx[i] - ax, dy = sy[i] - ay, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
      beam.visible = best >= 0;
      if (best >= 0) { beamPos.set(pts.subarray(3 * best, 3 * best + 3), 3); beamGeo.attributes.position.needsUpdate = true; }
      draw();
      pps = rate(pps, lit, dt);
      if (now - hudAt > 250) {
        hudAt = now;
        hudText.textContent = `${steering ? "you're steering the laser" : touch ? "tap to aim the laser" : "move your pointer to steer the laser"} · ${fmt(pps)} pts/s`;
      }
    };
    const ro = new ResizeObserver(() => { if (ready) project(); });
    ro.observe(canvas);
    // Start steering once the opening sweep has painted the whole street.
    reveal.then(() => { if (stopped) return; project(); ready = true; });
    // The steering loop sleeps once the hero scrolls off screen.
    const stopWatch = onScreen(canvas, (vis) => {
      if (vis && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      else if (!vis && raf) { cancelAnimationFrame(raf); raf = 0; }
    });

    cleanup = () => {
      stopWatch();
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", onPointer);
      host.removeEventListener("pointerdown", onPointer);
      host.removeEventListener("pointerleave", onLeave);
      scene.remove(beam); beamGeo.dispose(); beamMat.dispose();
    };
  },
  unmount() {
    stopped = true;
    cleanup?.();
    view?.dispose();
    if (root) root.innerHTML = "";
    view = root = cleanup = undefined;
  },
};
export default exp;
