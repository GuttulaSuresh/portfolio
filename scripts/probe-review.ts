// Dev check for the review fixes: short phones remount demos, the 3D view leaves page scroll alone,
// and no-WebGL Chrome still shows timings and fallbacks. Text only.
import { openPage } from "./cdp";
const url = process.argv[2];
const HOSTS = ["photon", "pipeline", "sort", "divider", "graph", "rope", "pumpkin", "place"];

// 1. short phone (375 × 540): every host mounts when scrolled to, including after leaving and coming back
{
  const p = await openPage(url, 375, 540, { mobile: true });
  const firstPass: Record<string, boolean> = {}, secondPass: Record<string, boolean> = {};
  for (const pass of [firstPass, secondPass]) for (const id of HOSTS) {
    await p.ev(`document.querySelector('[data-host="${id}"]').scrollIntoView({block:'center'})`); await Bun.sleep(id === "pipeline" ? 4000 : 900);
    pass[id] = await p.ev(`document.querySelector('[data-host="${id}"]').classList.contains('exp-mounted')`);
  }
  console.log(JSON.stringify({ shortPhone: { firstPass, secondPass }, errors: p.errors }));
  p.close();
}
// 2. wheel and vertical swipe over the pipeline's 3D view scroll the page
for (const [w, h, mobile] of [[1440, 900, false], [375, 800, true]] as const) {
  const p = await openPage(url, w, h, { mobile });
  await p.ev(`document.querySelector('[data-host="pipeline"]').scrollIntoView({block:'center'})`); await Bun.sleep(4000);
  const r = await p.ev(`(() => { const c = document.querySelector('.pts-canvas').getBoundingClientRect(); return { x: c.x + c.width / 2, y: c.y + c.height / 2 }; })()`);
  const y0 = await p.ev("scrollY");
  if (mobile) {
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r.x, y: r.y + 100 }] });
    for (let i = 1; i <= 10; i++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: r.x, y: r.y + 100 - i * 20 }] }); await Bun.sleep(16); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } else {
    await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: r.x, y: r.y, deltaX: 0, deltaY: 400 });
  }
  await Bun.sleep(800);
  console.log(JSON.stringify({ width: w, input: mobile ? "vertical swipe" : "wheel", pageScrolledBy: Math.round((await p.ev("scrollY")) - y0), errors: p.errors }));
  p.close();
}
// 3. WebGL disabled: pipeline still times, PHOTON falls back to its static text
{
  const p = await openPage(url, 1440, 900, { flags: ["--disable-webgl", "--disable-3d-apis"] });
  await p.ev(`document.querySelector('[data-host="pipeline"]').scrollIntoView({block:'center'})`); await Bun.sleep(6000);
  const pipe = await p.ev(`({ status: document.querySelector('.pts-status')?.textContent, bars: [...document.querySelectorAll('.bar-label')].map(e => e.textContent), caption: document.querySelector('.pts-caption')?.textContent })`);
  await p.ev(`document.querySelector('[data-host="photon"]').scrollIntoView({block:'center'})`); await Bun.sleep(1500);
  const photon = await p.ev(`(() => { const h = document.querySelector('[data-host="photon"]'); const f = h.querySelector('.exp-static'); return { cls: h.className, fallbackVisible: !!f && getComputedStyle(f).display !== 'none', text: f?.textContent.slice(0, 60) }; })()`);
  console.log(JSON.stringify({ noWebGL: { pipe, photon }, errors: p.errors }));
  p.close();
}
process.exit(0);
