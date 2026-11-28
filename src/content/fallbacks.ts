import { HW_FIT } from "../pipeline/hwfit";

// What each experiment host shows with JavaScript off, before it mounts, or when it fails (review fix 3).
// Numbers come from the lidar-prep README reference run.
const REF = [
  ["crop", "2.1", "71,953", "69,434"], ["voxel", "95.4", "69,434", "23,822"], ["ground", "42.0", "23,822", "14,230"],
  ["cluster", "142.0", "14,230", "24 clusters"], ["boxes", "2.5", "24", "20 boxes"],
] as const;

const fig = (body: string, caption: string) => `<figure class="exp-static">${body}<figcaption class="mono">${caption}</figcaption></figure>`;

export const FALLBACKS: Record<string, string> = {
  pipeline: fig(
    `<table class="ref-table"><thead><tr><th>stage</th><th>ms</th><th>points in</th><th>points out</th><th>best fit</th></tr></thead><tbody>${
      REF.map(([s, ms, a, b]) => `<tr><td class="mono">${s}</td><td>${ms}</td><td>${a}</td><td>${b}</td><td>${HW_FIT[s][0]}</td></tr>`).join("")
    }<tr><td class="mono">total</td><td>284.1</td><td></td><td></td><td></td></tr></tbody></table>`,
    "reference run from the lidar-prep README (synthetic seed 7, Intel i9, NumPy). The live 3D version needs JavaScript and WebGL.",
  ),
  sort: fig(
    `<ul class="ref-calls">${Object.entries(HW_FIT).map(([s, [cls, why]]) => `<li><b class="mono">${s}</b> → ${cls}: ${why}.</li>`).join("")}</ul>`,
    "my call for each stage; with JavaScript you can sort them yourself first",
  ),
  photon: fig("", "an interactive scan: change the beams, range noise and dropout and watch the returns change (needs JavaScript and WebGL)"),
  stream: fig("", "points flowing through the FPGA front end one clock at a time (needs JavaScript)"),
  divider: fig(`<p class="mono">floor(v / 15) = ((v + 15·2185) · 69906 &gt;&gt; 20) − 2185, exact for all 65,536 signed 16-bit inputs</p>`, "with JavaScript you can try any value"),
  graph: fig("", "a force graph of a made-up computer's folders and files (needs JavaScript)"),
  rope: fig("", "a lemon-and-chilli charm on a rope you can grab and fling (needs JavaScript)"),
  pumpkin: fig("", "a pumpkin with a camphor flame that follows you and smashes at the bottom (needs JavaScript)"),
  car: fig("", "a rotatable 3D car with a roof-line lidar (needs JavaScript and WebGL). A stand-in car, not an official Volvo model (CC BY 4.0 model by Eric Chadwick / Darmstadt Graphics Group)."),
  place: fig(`<a href="https://guttulasuresh--117b3d40dbcc11f182981607ee4eb77e.web.val.run/tap" target="_blank" rel="noopener">open the shared canvas</a>`, "a shared pixel canvas on my GitHub profile"),
};
