// Dev check: arrival sweep finishes and stops its loop; PHOTON sliders recast the scan. Text only.
// Usage: bun run dev (other terminal), then  bun scripts/probe-arrival.ts http://127.0.0.1:5173/ [--still]
import { openPage } from "./cdp";
const url = process.argv[2];
const countRaf = `(() => { const r = window.requestAnimationFrame.bind(window); window.__raf = 0; window.requestAnimationFrame = (cb) => { window.__raf++; return r(cb); }; })()`;

for (const [w, h, mobile, reduced] of [[1440, 900, false, false], [375, 800, true, false], [1440, 900, false, true]] as const) {
  const p = await openPage(url, w, h, { mobile, reducedMotion: reduced, init: countRaf });
  await Bun.sleep(3500);
  const a = await p.ev("window.__raf"); await Bun.sleep(1500); const b = await p.ev("window.__raf");
  const arrival = await p.ev(`(() => { const h = document.querySelector('[data-host="arrival"]'); const r = h.getBoundingClientRect(); return h.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); })()`);
  if (!/ [1-9]\d*x[1-9]\d*$/.test(arrival)) console.error("ARRIVAL HAS NO SIZE: " + arrival);
  const h1 = await p.ev(`(() => { const r = document.querySelector('h1').getBoundingClientRect(); return Math.round(r.top) + '..' + Math.round(r.bottom) + ' of ' + innerHeight })()`);
  await p.ev(`document.querySelector('[data-host="photon"]').scrollIntoView({block:'center'})`); await Bun.sleep(2500);
  const before = await p.ev(`document.querySelector('.photon-caption')?.textContent`);
  await p.ev(`(() => { const i = document.querySelector('input[data-key="beams"]'); i.value = 16; i.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  await Bun.sleep(600);
  const after = await p.ev(`document.querySelector('.photon-caption')?.textContent`);
  const out = await p.ev(`document.querySelector('[data-out="beams"]').textContent`);
  console.log(JSON.stringify({ width: w, reduced, arrival, rafWhileIdle: b - a, h1, photonBefore: before, photonAfter16Beams: after, beamsOutput: out, docW: await p.ev("document.documentElement.scrollWidth"), errors: p.errors }));
  if (process.argv.includes("--still") && w === 1440 && !reduced) {
    await p.ev("scrollTo(0,0)"); await Bun.sleep(4000);
    const shot = await p.send("Page.captureScreenshot", { format: "webp", quality: 70, clip: { x: 0, y: 0, width: 1440, height: 900, scale: 1 } });
    await Bun.write("public/img/arrival-still.webp", Buffer.from(shot.data, "base64"));
    console.log("saved public/img/arrival-still.webp (not viewed)");
  }
  p.close();
}
process.exit(0);
