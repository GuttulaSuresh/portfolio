// Tiny headless-Chrome driver over the DevTools protocol, for dev checks that read page state as text.
// It can save a screenshot to disk (used once, for the arrival fallback still) but never shows it to anyone.
const CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export async function openPage(url: string, w: number, h: number, o: { mobile?: boolean; reducedMotion?: boolean; init?: string; flags?: string[] } = {}) {
  const port = 9900 + Math.floor(Math.random() * 900);
  const proc = Bun.spawn([CH, "--headless=new", "--no-first-run", "--enable-unsafe-swiftshader", "--use-angle=swiftshader",
    `--user-data-dir=/tmp/sp-chrome-${port}`, `--remote-debugging-port=${port}`, ...(o.flags ?? []), "about:blank"], { stderr: "ignore", stdout: "ignore" });
  // Never leave a headless Chrome behind, even if the probe exits early or times out (orphans ate 10+ cores).
  const killIt = () => { try { proc.kill(); } catch {} };
  process.once("exit", killIt);
  let t: { type: string; webSocketDebuggerUrl: string }[] = [];
  for (let i = 0; i < 50 && !t.length; i++) {
    await Bun.sleep(200);
    try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter((x: { type: string }) => x.type === "page"); } catch { /* not up yet */ }
  }
  const ws = new WebSocket(t[0].webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pend = new Map<number, (v: any) => void>();
  const errors: string[] = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(String(m.data));
    if (d.id) pend.get(d.id)?.(d.result);
    if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
    if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errors.push(d.params.args.map((a: any) => a.value ?? a.description).join(" "));
  };
  const send = (method: string, params: object = {}) => new Promise<any>((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e: string) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result?.value;
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: !!o.mobile });
  if (o.mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  if (o.reducedMotion) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  if (o.init) await send("Page.addScriptToEvaluateOnNewDocument", { source: o.init });
  await send("Page.navigate", { url });
  await Bun.sleep(2000);
  return { send, ev, errors, close: () => { ws.close(); proc.kill(); } }; // the whole Chrome process exits with the probe
}
