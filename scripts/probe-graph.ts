// Dev check: SYSTEM graph mounts, its layout loop stops, hover shows a synthetic name. Text only.
import { openPage } from "./cdp";
const init = `(() => { const r = window.requestAnimationFrame.bind(window); window.__raf = 0; window.requestAnimationFrame = (cb) => { window.__raf++; return r(cb); }; })()`;
for (const [w, h, mobile] of [[1440, 900, false], [375, 800, true]] as const) {
  const p = await openPage(process.argv[2], w, h, { mobile, init });
  await p.ev(`document.querySelector('[data-host="graph"]').scrollIntoView({block:'center'})`); await Bun.sleep(8000);
  const a = await p.ev("window.__raf"); await Bun.sleep(1000); const b = await p.ev("window.__raf");
  const r = await p.ev(`(() => { const c = document.querySelector('.graph-canvas').getBoundingClientRect(); return {x: c.x + c.width/2, y: c.y + c.height/2, w: Math.round(c.width), h: Math.round(c.height)}; })()`);
  let tip = "";
  for (let dx = -40; dx <= 40 && (!tip || tip.startsWith("hover")); dx += 4) {
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: r.x + dx, y: r.y + dx / 2 });
    await Bun.sleep(30);
    tip = await p.ev(`document.querySelector('.graph-tip').textContent`);
  }
  console.log(JSON.stringify({ width: w, canvas: `${r.w}x${r.h}`, rafAfterSettle: b - a, tip, docW: await p.ev("document.documentElement.scrollWidth"), errors: p.errors }));
  p.close();
}
process.exit(0);
