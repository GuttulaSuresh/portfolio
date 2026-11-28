// Dev check: loads the page in headless Chrome over CDP and prints the POINTS experiment state as text (no screenshots).
// Usage: bun run dev (other terminal), then  bun scripts/probe-pipeline.ts http://127.0.0.1:5173/ 1440 900
const [url, w, h] = [process.argv[2], +process.argv[3], +process.argv[4]];
const CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9333 + Math.floor(Math.random() * 500);
const proc = Bun.spawn([CH, "--headless=new", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--no-first-run",
  `--user-data-dir=/tmp/sp-chrome-${port}`, `--remote-debugging-port=${port}`, `--window-size=${w},${h}`, "about:blank"], { stderr: "ignore", stdout: "ignore" });
let targets: any[] = [];
for (let i = 0; i < 50 && !targets.length; i++) {
  await Bun.sleep(200);
  try { targets = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter((t: any) => t.type === "page"); } catch {}
}
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map<number, (v: any) => void>(); const errors: string[] = [];
ws.onmessage = (m) => {
  const d = JSON.parse(String(m.data));
  if (d.id && pending.has(d.id)) pending.get(d.id)!(d.result);
  if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
  if (d.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(d.params.type)) errors.push(d.params.args.map((a: any) => a.value ?? a.description).join(" "));
};
const send = (method: string, params = {}) => new Promise<any>((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr: string) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.value;
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 720 });
await send("Page.navigate", { url }); await Bun.sleep(2500);
console.log(await ev(`(() => { const e = document.querySelector('[data-host="pipeline"]'); e.scrollIntoView(); return 'scrolled'; })()`));
await Bun.sleep(12000);
console.log(JSON.stringify(await ev(`({
  hostClass: document.querySelector('[data-host="pipeline"]').className,
  caption: document.querySelector('[data-host="pipeline"] .pts-caption')?.textContent,
  bars: [...document.querySelectorAll('[data-host="pipeline"] .bar-label')].map(e => e.textContent),
  canvas: (() => { const c = document.querySelector('.pts-canvas'); return c ? c.width + 'x' + c.height : null })(),
  docW: document.documentElement.scrollWidth, winW: innerWidth,
  pressed: document.querySelector('[data-host="pipeline"] [aria-pressed="true"]')?.textContent?.trim(),
})`), null, 1));
await ev(`document.querySelector('[data-stage="ground"]').click()`); await Bun.sleep(300);
console.log("after clicking ground:", await ev(`document.querySelector('[data-host="pipeline"] .pts-caption').textContent`));
console.log("errors:", errors.length ? errors : "none");
ws.close(); proc.kill();
process.exit(0);
export {};
