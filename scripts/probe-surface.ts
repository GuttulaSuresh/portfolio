// Dev check: rope fling and rest, pumpkin follow and smash, github-place image or fallback. Text only.
import { openPage } from "./cdp";
const init = `(() => { const r = window.requestAnimationFrame.bind(window); window.__raf = 0; window.requestAnimationFrame = (cb) => { window.__raf++; return r(cb); }; })()`;
for (const [w, h, mobile] of [[1440, 900, false], [375, 800, true]] as const) {
  const p = await openPage(process.argv[2], w, h, { mobile, init });
  const rect = (sel: string) => p.ev(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; })()`);
  const ptr = async (type: string, x: number, y: number) => mobile
    ? p.send("Input.dispatchTouchEvent", { type: type === "down" ? "touchStart" : type === "up" ? "touchEnd" : "touchMove", touchPoints: type === "up" ? [] : [{ x, y }] })
    : p.send("Input.dispatchMouseEvent", { type: type === "down" ? "mousePressed" : type === "up" ? "mouseReleased" : "mouseMoved", x, y, button: "left", buttons: type === "up" ? 0 : 1, clickCount: 1 });
  // rope
  await p.ev(`document.querySelector('[data-host="rope"]').scrollIntoView({block:'center'})`); await Bun.sleep(1500);
  const rc = await rect('[data-host="rope"] canvas');
  const sy0 = await p.ev("scrollY");
  await ptr("down", rc.x + 10, rc.y + rc.h - 10); await ptr("move", rc.x + 10, rc.y + rc.h - 60); await ptr("up", rc.x + 10, rc.y + rc.h - 60);
  const ropeIdleTouch = (await p.ev("window.__raf"));
  await Bun.sleep(2500); // let momentum scrolling finish
  await p.ev(`document.querySelector('[data-host="rope"]').scrollIntoView({block:'center'})`); await Bun.sleep(1500);
  const rc2 = await rect('[data-host="rope"] canvas'); // the outside touch may have scrolled the page, which is correct
  const cx = rc2.x + rc2.w / 2, cy = rc2.y + 4 + 170;
  await ptr("down", cx, cy);
  for (let i = 1; i <= 10; i++) { await ptr("move", cx + i * 12, cy - i * 3); await Bun.sleep(16); }
  await ptr("up", cx + 120, cy - 30);
  await Bun.sleep(300);
  const a = await p.ev("window.__raf"); await Bun.sleep(9000); const b = await p.ev("window.__raf"); await Bun.sleep(1000); const c = await p.ev("window.__raf");
  // pumpkin
  await p.ev(`document.querySelector('[data-host="pumpkin"]').scrollIntoView({block:'center'})`); await Bun.sleep(1500);
  const pc = await rect('[data-host="pumpkin"] canvas');
  const px = pc.x + pc.w / 2, py = pc.y + pc.h * 0.35;
  await ptr("down", px, py);
  for (let i = 1; i <= 25; i++) { await ptr("move", px, py + (pc.h * 0.65 - 5) * (i / 25)); await Bun.sleep(16); }
  await Bun.sleep(400);
  const smashing = await p.ev(`window.__raf`); await Bun.sleep(300); const smashing2 = await p.ev(`window.__raf`);
  await ptr("up", px, pc.y + pc.h - 5);
  // place
  await p.ev(`document.querySelector('[data-host="place"]').scrollIntoView({block:'center'})`); await Bun.sleep(3000);
  const place = await p.ev(`(() => { const i = document.querySelector('.place img'); return { src: i.getAttribute('src').slice(0, 40), loaded: i.complete && i.naturalWidth > 0, caption: document.querySelector('.place figcaption').textContent }; })()`);
  console.log(JSON.stringify({ width: w, input: mobile ? "touch" : "mouse", touchOutsideCharmScrolledPage: (await p.ev("scrollY")) !== sy0 || undefined, rafAfterMissedGrab: ropeIdleTouch, ropeAnimatingAfterFling: b - a > 100, ropeFramesAfterRest: c - b, pumpkinAnimatingDuringSmash: smashing2 - smashing > 5, place, docW: await p.ev("document.documentElement.scrollWidth"), errors: p.errors }));
  p.close();
}
process.exit(0);
