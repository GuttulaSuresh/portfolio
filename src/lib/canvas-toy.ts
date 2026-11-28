// Shared plumbing for the 2D canvas toys: sizing, a frame loop that runs only while something moves,
// and pointer coordinates in canvas space.
export function canvasToy(el: HTMLElement, label: string, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, stepFn: (dt: number) => boolean) {
  el.innerHTML = `<canvas class="toy-canvas panel" role="img" aria-label="${label}"></canvas>`;
  const canvas = el.querySelector("canvas")!;
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, raf = 0, last = 0;
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth || 400; h = canvas.clientHeight || 360;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const paint = () => { if (ctx) { ctx.clearRect(0, 0, w, h); draw(ctx, w, h); } };
  const frame = (t: number) => {
    const dt = Math.min(1 / 30, last ? (t - last) / 1000 : 1 / 60);
    last = t;
    let moving = false;
    for (let i = 0; i < 2; i++) moving = stepFn(dt / 2) || moving; // two substeps for stability
    paint();
    raf = moving ? requestAnimationFrame(frame) : 0;
    if (!raf) last = 0;
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const local = (e: PointerEvent): [number, number] => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { size(); paint(); }) : undefined;
  ro?.observe(canvas);
  size();
  return { canvas, wake, paint, local, size: () => [w, h] as const, dispose: () => { cancelAnimationFrame(raf); ro?.disconnect(); } };
}
