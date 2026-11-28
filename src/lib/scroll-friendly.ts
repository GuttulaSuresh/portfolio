// Keeps an orbit-controlled 3D view from taking over page scroll (review fix 2):
// a plain wheel scrolls the page, ctrl/cmd + wheel zooms the view, and vertical
// touch swipes stay with the page while horizontal drags still orbit.
interface Vec { x: number; y: number; z: number }
export interface ZoomableControls { enableZoom: boolean; target: Vec; object: { position: Vec }; update(): void }

export function scrollFriendly(canvas: HTMLElement, controls: ZoomableControls): () => void {
  controls.enableZoom = false; // OrbitControls then never calls preventDefault on wheel
  canvas.style.touchAction = "pan-y"; // set after OrbitControls, which forces "none"
  const onWheel = (e: WheelEvent) => {
    if (!(e.ctrlKey || e.metaKey)) return; // let the page scroll
    e.preventDefault();
    const k = Math.exp(Math.max(-1, Math.min(1, e.deltaY * 0.002)));
    const p = controls.object.position, t = controls.target;
    p.x = t.x + (p.x - t.x) * k; p.y = t.y + (p.y - t.y) * k; p.z = t.z + (p.z - t.z) * k;
    controls.update();
  };
  canvas.addEventListener("wheel", onWheel, { passive: false });
  return () => canvas.removeEventListener("wheel", onWheel);
}
