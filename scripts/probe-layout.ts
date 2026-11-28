// Dev check: how much of the screen the content uses, and the biggest empty vertical gap. Text only.
import { openPage } from "./cdp";
for (const [w, h] of [[1440, 900], [2560, 1080], [375, 800]] as const) {
  const p = await openPage(process.argv[2], w, h, { mobile: w < 720 });
  // scroll through so every experiment mounts, then back to top
  const H = await p.ev("document.documentElement.scrollHeight");
  for (let y = 0; y < H; y += h) { await p.ev(`scrollTo(0, ${y})`); await Bun.sleep(350); }
  await Bun.sleep(1500);
  const m = await p.ev(`(() => {
    const els = [...document.querySelectorAll('.layer-title, .project > header, .exp-host:not(.arrival-host):not(.field-host), .summary, .story > *, .next-project, .project-index, .gallery')].filter(e => e.getBoundingClientRect().height > 0);
    const rs = els.map(e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY }; });
    const right = Math.max(...rs.map(r => r.r)), left = Math.min(...rs.map(r => r.l));
    const ys = rs.map(r => [r.t, r.b]).sort((a, b) => a[0] - b[0]);
    let gap = 0, end = ys[0][1];
    for (const [t, b] of ys) { gap = Math.max(gap, t - end); end = Math.max(end, b); }
    const pageH = document.documentElement.scrollHeight;
    return { usedWidthPct: Math.round(((right - left) / innerWidth) * 100), maxEmptyGapPx: Math.round(gap), maxEmptyGapScreens: +(gap / innerHeight).toFixed(2), pageScreens: +(pageH / innerHeight).toFixed(1), docW: document.documentElement.scrollWidth };
  })()`);
  console.log(JSON.stringify({ width: w, ...m, errors: p.errors.length }));
  p.close();
}
process.exit(0);
