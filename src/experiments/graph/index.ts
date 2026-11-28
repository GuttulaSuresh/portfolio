import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Experiment } from "../contract";
import { branchColors, layout, step, syntheticTree, type Layout, fitRadius, labelTargets, nodeRadius, placeLabelBoxes, systemPanel, humanSize } from "./data";
import { scrollFriendly } from "../../lib/scroll-friendly";
import { tuneRenderer } from "../../lib/gl";

let root: HTMLElement | undefined;
let cleanup: (() => void) | undefined;

const human = (kb: number) => (kb > 1e6 ? `${(kb / 1e6).toFixed(1)} GB` : kb > 1e3 ? `${(kb / 1e3).toFixed(1)} MB` : `${kb} KB`);
const IDLE_TIP = "drag to rotate · hover a dot · synthetic data, not a real disk";

// A stand-in for mac-graph: same idea (every folder and file as one connected graph), made-up names and sizes.
// Rendered in 3D: one colour per top-level folder branch, slow auto-rotate until you grab it.
const exp: Experiment = {
  mount(el, opts) {
    root = el;
    el.innerHTML = `<div class="graph-wrap"><div class="graph"><canvas class="graph-canvas panel" role="img" aria-label="A rotating 3D graph of a made-up computer's folders and files, coloured by top-level folder. Drag to rotate, hover a dot to see its name and size."></canvas>
      <div class="graph-labels" aria-hidden="true"></div><p class="graph-key mono">dot size = disk space used · every top-level folder is labelled</p><ul class="graph-legend mono"></ul>
      <p class="graph-tip mono" aria-live="polite">${IDLE_TIP}</p></div><aside class="graph-sys"></aside></div>`;
    const canvas = el.querySelector("canvas")!, tip = el.querySelector(".graph-tip")!;
    const tree = syntheticTree(11, opts.quality === "high" ? 400 : 220);
    const l: Layout = layout(tree, 3);
    const n = tree.nodes.length, maxSize = tree.nodes[0].size;
    const minSize = Math.min(...tree.nodes.map((nd) => Math.max(1, nd.size)));
    const radius = (i: number) => nodeRadius(tree.nodes[i].size, minSize, maxSize); // dot size = disk use
    const colors = branchColors(tree);
    const sys = systemPanel(tree);
    el.querySelector(".graph-sys")!.innerHTML = `<p class="gs-title mono">System · ${sys.machine.note}</p>
      <dl>
        <div><dt>Processor</dt><dd>${sys.machine.cpu}</dd></div><div><dt>Graphics</dt><dd>${sys.machine.gpu}</dd></div>
        <div><dt>Memory</dt><dd>${sys.machine.memory}</dd></div><div><dt>OS</dt><dd>${sys.machine.os}</dd></div>
        <div><dt>Disk</dt><dd>${humanSize(sys.used)} used of ${humanSize(sys.diskTotal)}</dd></div>
        <div><dt>Free</dt><dd>${humanSize(sys.free)}</dd></div>
        <div><dt>Scanned</dt><dd>${sys.files.toLocaleString("en-US")} files · ${sys.folders.toLocaleString("en-US")} folders</dd></div>
        <div><dt>Largest folder</dt><dd>${sys.largest.name} · ${humanSize(sys.largest.size)}</dd></div>
      </dl>
      <div class="gs-bar" aria-label="disk used"><span style="width:${Math.max(1, (sys.used / sys.diskTotal) * 100).toFixed(1)}%"></span></div>
      <p class="gs-note mono">names and sizes only, never file contents</p>`;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: opts.quality === "high", alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, opts.quality === "high" ? 2 : 1));
    tuneRenderer(renderer);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 1, 5000);
    camera.position.set(0, 120, 620);
    const controls = new OrbitControls(camera, canvas);
    const spin = !opts.reducedMotion;
    controls.autoRotate = spin;
    controls.autoRotateSpeed = 0.8;
    controls.enableDamping = spin; // damping needs a frame loop
    controls.enablePan = false;
    const unscroll = scrollFriendly(canvas, controls);
    controls.addEventListener("start", () => { controls.autoRotate = false; });

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(1, 2, 3);
    scene.add(sun);

    // Nodes: one instanced sphere mesh, coloured and scaled per node.
    const sphere = new THREE.SphereGeometry(1, opts.quality === "high" ? 14 : 8, opts.quality === "high" ? 10 : 6);
    const nodeMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 });
    const nodes = new THREE.InstancedMesh(sphere, nodeMat, n);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) nodes.setColorAt(i, c.setRGB(colors[3 * i], colors[3 * i + 1], colors[3 * i + 2]));
    scene.add(nodes);

    // Links: thin lines tinted with the child's colour.
    const linkPos = new Float32Array(tree.links.length * 6), linkCol = new Float32Array(tree.links.length * 6);
    tree.links.forEach(([, b], k) => {
      for (const o of [0, 3]) for (let j = 0; j < 3; j++) linkCol[6 * k + o + j] = colors[3 * b + j] * 0.45;
    });
    const linkGeo = new THREE.BufferGeometry();
    linkGeo.setAttribute("position", new THREE.BufferAttribute(linkPos, 3));
    linkGeo.setAttribute("color", new THREE.BufferAttribute(linkCol, 3));
    const linkMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.35 }); // faint, so the dots and labels lead
    scene.add(new THREE.LineSegments(linkGeo, linkMat));

    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    let hover = -1;
    const sync = () => {
      for (let i = 0; i < n; i++) {
        const r = radius(i) * (i === hover ? 1.8 : 1);
        nodes.setMatrixAt(i, m.compose(v.set(l.x[i], l.y[i], l.z[i]), q, sc.set(r, r, r)));
      }
      nodes.instanceMatrix.needsUpdate = true;
      nodes.computeBoundingSphere();
      tree.links.forEach(([a, b], k) => {
        linkPos.set([l.x[a], l.y[a], l.z[a], l.x[b], l.y[b], l.z[b]], 6 * k);
      });
      linkGeo.attributes.position.needsUpdate = true;
      linkGeo.computeBoundingSphere();
    };
    // Keep the whole graph in view as it settles.
    const frame = () => {
      // Frame the bulk of the graph (75% of nodes) so it fills the box; a few outliers may reach the edge.
      const rmax = fitRadius(l.x, l.y, l.z, 0.75);
      const dist = (rmax * 0.95) / Math.sin((camera.fov * Math.PI) / 360) / Math.min(1, camera.aspect);
      camera.position.setLength(dist);
    };
    // Labels for the root and top-level folders, projected to screen space each frame; a legend for the colours.
    const targets = labelTargets(tree);
    const labelBox = el.querySelector<HTMLElement>(".graph-labels")!;
    labelBox.innerHTML = targets.map((t) => `<span class="graph-label${t.id === 0 ? " root" : ""}">${t.text}</span>`).join("");
    const labelEls = [...labelBox.children] as HTMLElement[];
    const hex = (i: number) => "#" + [0, 1, 2].map((j) => Math.round(colors[3 * i + j] * 255).toString(16).padStart(2, "0")).join("");
    el.querySelector(".graph-legend")!.innerHTML = targets.slice(1).map((t) => `<li><span class="swatch" style="background:${hex(t.id)}"></span>${t.text.split(" · ")[0]}</li>`).join("");
    const pv = new THREE.Vector3();
    const placeLabels = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const boxes = targets.map((t, k) => {
        pv.set(l.x[t.id], l.y[t.id], l.z[t.id]).project(camera);
        const lw = labelEls[k].offsetWidth || 120, lh = labelEls[k].offsetHeight || 22;
        return { x: ((pv.x + 1) / 2) * w - lw / 2, y: ((1 - pv.y) / 2) * h - lh - 10, w: lw, h: lh };
      });
      placeLabelBoxes(boxes, w, h).forEach((b, k) => { labelEls[k].style.transform = `translate(${b.x}px, ${b.y}px)`; labelEls[k].style.opacity = "1"; });
    };
    const draw = () => { renderer.render(scene, camera); placeLabels(); };

    const resize = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(() => { resize(); frame(); if (!spin) draw(); });
    ro.observe(canvas);
    resize();

    let hot = true;
    if (opts.reducedMotion) { while (step(l)); hot = false; }
    sync(); frame();
    let raf = 0;
    const loop = () => {
      if (hot) { hot = step(l); sync(); frame(); }
      controls.update();
      draw();
      raf = requestAnimationFrame(loop);
    };
    if (spin) raf = requestAnimationFrame(loop);
    else { controls.addEventListener("change", draw); draw(); }

    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      const best = ray.intersectObject(nodes)[0]?.instanceId ?? -1;
      if (best === hover) return;
      hover = best;
      tip.textContent = best < 0 ? IDLE_TIP : `${tree.nodes[best].name}${tree.nodes[best].folder ? "/" : ""} · ${human(tree.nodes[best].size)}`;
      sync();
      if (!spin) draw();
    };
    canvas.addEventListener("pointermove", onMove);
    const onLost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; opts.onFail?.(); };
    canvas.addEventListener("webglcontextlost", onLost);

    cleanup = () => {
      cancelAnimationFrame(raf); raf = 0;
      ro.disconnect(); unscroll(); controls.dispose();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("webglcontextlost", onLost);
      sphere.dispose(); nodeMat.dispose(); nodes.dispose(); linkGeo.dispose(); linkMat.dispose();
      renderer.dispose();
    };
  },
  unmount() {
    cleanup?.();
    if (root) root.innerHTML = "";
    root = cleanup = undefined;
  },
};
export default exp;
