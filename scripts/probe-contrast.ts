// Dev check: contrast of every visible text element against the background it actually sits on. Text only.
import { openPage } from "./cdp";
const fn = `(() => {
  const parse = (c) => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return { r, g, b, a }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const tokenBg = (e) => { const v = getComputedStyle(e).getPropertyValue("--ink").trim(); const m = v.match(/^#(..)(..)(..)$/); return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16), a: 1 } : null; };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== "none" && e.matches(".panel, .cinema, .arrival")) { const t = tokenBg(e); if (t) return t; } if (s.backgroundImage !== 'none' && e.matches('.pts-stage')) return parse(getComputedStyle(e).getPropertyValue('--ink').trim().replace(/#(..)(..)(..)/, (_, a, b, c) => 'rgb(' + parseInt(a,16) + ',' + parseInt(b,16) + ',' + parseInt(c,16) + ')')); const c = parse(s.backgroundColor); if (c && c.a > 0.9) return c; } return parse(getComputedStyle(document.body).backgroundColor); };
  const fails = []; let checked = 0;
  for (const el of document.querySelectorAll('body *')) {
    if (!el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    if (!r.width || !r.height || s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) continue;
    const fg = parse(s.color), bg = bgOf(el); if (!fg || !bg) continue;
    const L1 = lum(fg), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 600);
    checked++;
    if (ratio < (large ? 3 : 4.5)) fails.push((el.className || el.tagName) + ' "' + el.textContent.trim().slice(0, 30) + '" ' + ratio.toFixed(2));
  }
  return { checked, fails: fails.slice(0, 12), failCount: fails.length, bodyBg: getComputedStyle(document.body).backgroundColor };
})()`;
for (const theme of ["light", "dark"]) for (const [w, h] of [[1440, 900], [2560, 1080], [375, 800]] as const) {
  const p = await openPage(process.argv[2], w, h, { mobile: w < 720, init: theme === "dark" ? `try{localStorage.setItem("theme","dark")}catch(e){}` : `try{localStorage.removeItem("theme")}catch(e){}` });
  const H = await p.ev("document.documentElement.scrollHeight");
  const all = { checked: 0, failCount: 0, fails: [] as string[], bodyBg: "" };
  for (let y = 0; y < H; y += h) {
    await p.ev(`scrollTo(0, ${y})`); await Bun.sleep(y === 0 ? 3500 : 900);
    const r = await p.ev(fn);
    all.checked += r.checked; all.failCount += r.failCount; all.bodyBg = r.bodyBg;
    for (const f of r.fails) if (!all.fails.includes(f) && all.fails.length < 10) all.fails.push(f);
  }
  console.log(JSON.stringify({ theme, width: w, ...all, errors: p.errors.length }));
  p.close();
}
process.exit(0);
