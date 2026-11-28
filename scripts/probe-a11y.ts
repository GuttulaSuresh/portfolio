// Dev check: keyboard-only reach, reduced motion across the whole page, and the page with JavaScript off. Text only.
// Also saves public/og.png (share image) with --og; the image is written to disk and not viewed.
import { openPage } from "./cdp";
const url = process.argv[2];
const countRaf = `(() => { const r = window.requestAnimationFrame.bind(window); window.__raf = 0; window.requestAnimationFrame = (cb) => { window.__raf++; return r(cb); }; })()`;

// 1. keyboard: Tab through the whole page, record what gets focus
{
  const p = await openPage(url, 1440, 900);
  await Bun.sleep(1500);
  const H = await p.ev("document.documentElement.scrollHeight");
  for (let y = 0; y < H; y += 900) { await p.ev(`scrollTo(0, ${y})`); await Bun.sleep(300); }
  await p.ev("scrollTo(0,0)"); await Bun.sleep(1500);
  const seen: string[] = [];
  for (let i = 0; i < 140; i++) {
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    const d = await p.ev(`(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); return (e.dataset.chip ? 'chip:' + e.dataset.chip : e.dataset.stage ? 'stage:' + e.dataset.stage : e.dataset.key ? 'slider:' + e.dataset.key : e.className.split(' ')[0] || e.tagName.toLowerCase()) + (s.outlineStyle !== 'none' ? '' : ' (NO OUTLINE)'); })()`);
    if (d) seen.push(d);
  }
  const uniq = [...new Set(seen)];
  console.log(JSON.stringify({ keyboardReach: uniq.length, noOutline: uniq.filter((s) => s.includes("NO OUTLINE")), sample: uniq.filter((s) => /chip|stage|slider|pts-rerun|div|reveal|sort-|a$|^a/.test(s)).slice(0, 30), errors: p.errors }));
  p.close();
}
// 2. reduced motion: scroll the whole page, then count frames while idle
{
  const p = await openPage(url, 1440, 900, { reducedMotion: true, init: countRaf });
  await Bun.sleep(1500);
  const H = await p.ev("document.documentElement.scrollHeight");
  for (let y = 0; y < H; y += 700) { await p.ev(`scrollTo(0, ${y})`); await Bun.sleep(700); }
  await Bun.sleep(2000);
  const a = await p.ev("window.__raf"); await Bun.sleep(2000); const b = await p.ev("window.__raf");
  console.log(JSON.stringify({ reducedMotionIdleFrames2s: b - a, mounted: await p.ev(`document.querySelectorAll('.exp-mounted').length`), errors: p.errors }));
  p.close();
}
// 3. JavaScript off: all the text must still be there
{
  const p = await openPage("about:blank", 1440, 900);
  await p.send("Emulation.setScriptExecutionDisabled", { value: true });
  await p.send("Page.navigate", { url }); await Bun.sleep(2500);
  const r = await p.send("Runtime.evaluate", { expression: "1", returnByValue: true });
  const dom = await p.send("DOM.getDocument", { depth: -1 });
  const html = (await p.send("DOM.getOuterHTML", { nodeId: dom.root.nodeId })).outerHTML as string;
  console.log(JSON.stringify({ jsOff: { h1: /<h1>Suresh Guttula<\/h1>/.test(html), layers: (html.match(/class="layer-title"/g) ?? []).length, storyHeadings: (html.match(/<h4>/g) ?? []).length, gaugeLinks: (html.match(/href="#layer-/g) ?? []).length, scriptRan: r.result?.value === 1 } }));
  p.close();
}
// 4. share image
if (process.argv.includes("--og")) {
  const p = await openPage(url, 1200, 630);
  await Bun.sleep(6000);
  const shot = await p.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
  await Bun.write("public/og.png", Buffer.from(shot.data, "base64"));
  console.log("saved public/og.png (not viewed)");
  p.close();
}
process.exit(0);
