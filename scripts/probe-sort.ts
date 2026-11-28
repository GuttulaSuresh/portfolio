// Dev check: drags sorting-game chips in headless Chrome (mouse at desktop, touch at phone width). Text only, no screenshots.
// Usage: bun run dev (other terminal), then  bun scripts/probe-sort.ts http://127.0.0.1:5173/
export {};
const url = process.argv[2];
const CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
async function session(w: number, h: number, mobile: boolean) {
  const port = 9900 + Math.floor(Math.random() * 500);
  const proc = Bun.spawn([CH, "--headless=new", "--no-first-run", `--user-data-dir=/tmp/sp-chrome-${port}`, `--remote-debugging-port=${port}`, "about:blank"], { stderr: "ignore", stdout: "ignore" });
  let t: any[] = [];
  for (let i = 0; i < 50 && !t.length; i++) { await Bun.sleep(200); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter((x: any) => x.type === "page"); } catch {} }
  const ws = new WebSocket(t[0].webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map<number, (v: any) => void>(); const errors: string[] = [];
  ws.onmessage = (m) => { const d = JSON.parse(String(m.data)); if (d.id) pend.get(d.id)?.(d.result); if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description); };
  const send = (method: string, params = {}) => new Promise<any>((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e: string) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  if (mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  await send("Page.navigate", { url }); await Bun.sleep(2500);
  await ev(`document.querySelector('[data-host="sort"]').scrollIntoView({block:"center"})`); await Bun.sleep(6000);
  await ev(`document.querySelector('[data-host="sort"]').scrollIntoView({block:"center"})`); await Bun.sleep(500);
  const rect = (sel: string) => ev(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`);
  return { send, ev, rect, errors, close: () => { ws.close(); proc.kill(); } };
}
async function drag(s: any, from: any, to: any, touch: boolean) {
  const steps = 8;
  if (touch) {
    await s.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: from.x, y: from.y }] });
    for (let i = 1; i <= steps; i++) await s.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps }] });
    await s.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } else {
    await s.send("Input.dispatchMouseEvent", { type: "mousePressed", x: from.x, y: from.y, button: "left", clickCount: 1 });
    for (let i = 1; i <= steps; i++) await s.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps, button: "left", buttons: 1 });
    await s.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: to.x, y: to.y, button: "left", clickCount: 1 });
  }
  await Bun.sleep(300);
}
for (const [w, h, mobile] of [[1440, 900, false], [375, 800, true]] as const) {
  const s = await session(w, h, mobile);
  const tops: number[] = [];
  for (let i = 0; i < 4; i++) { tops.push(await s.ev(`Math.round(document.querySelector('[data-host="sort"]').getBoundingClientRect().top)`)); await Bun.sleep(250); }
  const scrollBefore = await s.ev("scrollY");
  await drag(s, await s.rect('[data-chip="crop"]'), await s.rect('[data-bin="streaming"]'), mobile);
  const placed = await s.ev(`!!document.querySelector('[data-bin="streaming"] [data-chip="crop"]')`);
  const scrollAfter = await s.ev("scrollY");
  await s.ev(`document.querySelector('[data-chip="cluster"]').focus()`);
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "3", text: "3" });
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await Bun.sleep(200);
  const keyed = await s.ev(`!!document.querySelector('[data-bin="cpu"] [data-chip="cluster"]')`);
  const revealText = await s.ev(`[...document.querySelectorAll('.revealed')].map(e => e.textContent.replace(/\\s+/g,' ').trim())`);
  const docW = await s.ev("document.documentElement.scrollWidth");
  console.log(JSON.stringify({ width: w, input: mobile ? "touch" : "mouse", settledTops: tops, dragPlacedCrop: placed, pageScrolledDuringDrag: scrollAfter !== scrollBefore, keyboardPlacedCluster: keyed, revealText, docW, errors: s.errors }));
  s.close();
}
process.exit(0);
