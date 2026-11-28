import type { Experiment } from "../contract";
import { V_MAX, V_MIN, checkAll, steps } from "./math";

let root: HTMLElement | undefined;
const f = (n: number) => n.toLocaleString("en-US");

// Values from the lidar-prep README (Yosys synth_ecp5 + nextpnr-ecp5, LFE5U-85F).
const STATS: [string, string][] = [
  ["26", "LUT4"], ["85", "carry cells"], ["41", "flip-flops"], ["3", "of 156 DSP multipliers"], ["93.3", "MHz ≈ 93 million points per second"],
];

// The divide-by-15 front end as a datapath: the value flows through four hardware stages into the voxel index.
const exp: Experiment = {
  mount(el) {
    root = el;
    el.innerHTML = `
      <div class="div">
        <p class="div-intro">Dividing by 15 in hardware would need a divider circuit. Instead the front end adds a bias, multiplies by a fixed reciprocal and shifts. Try any coordinate.</p>
        <div class="div-input">
          <label class="mono">v (cm) <input type="number" min="${V_MIN}" max="${V_MAX}" step="1" value="149"></label>
          <input type="range" min="${V_MIN}" max="${V_MAX}" step="1" value="149" aria-label="v in centimetres">
        </div>
        <ol class="dp" aria-label="Datapath"></ol>
        <p class="div-result mono" aria-live="polite"></p>
        <p class="div-check mono"></p>
        <div class="stats" aria-label="Synthesis + place-and-route estimate, not a board">
          ${STATS.map(([n, l]) => `<div class="stat"><b>${n}</b> ${l}</div>`).join("")}
        </div>
        <p class="stats-note mono">synthesis + place-and-route estimate, not a board · simulation vs Python reference: bit-exact, 0 mismatches (~9,000 scan points + 12 edge cases)</p>
      </div>`;
    const num = el.querySelector<HTMLInputElement>("input[type=number]")!;
    const range = el.querySelector<HTMLInputElement>("input[type=range]")!;
    const dp = el.querySelector(".dp")!;
    const show = (raw: number) => {
      const v = Math.max(V_MIN, Math.min(V_MAX, Math.round(Number.isFinite(raw) ? raw : 0)));
      const s = steps(v);
      dp.innerHTML =
        `<li class="dp-in"><span class="dp-label mono">input</span><b>${f(v)}</b><span class="dp-unit mono">cm</span></li>` +
        s.map((x, i) => `<li class="dp-stage" style="--i:${i}"><span class="dp-label mono">${x.label}</span><span class="dp-expr mono">${x.expr.replace(/-?\d+/g, (m) => f(Number(m)))}</span><b>${f(x.value)}</b></li>`).join("") +
        `<li class="dp-out"><span class="dp-label mono">voxel index</span><b>${s[3].value}</b></li>`;
      el.querySelector(".div-result")!.textContent = `voxel ${s[3].value} for v = ${v} cm · true floor(${v} / 15) = ${Math.floor(v / 15)}`;
      dp.classList.remove("pulse"); void (dp as HTMLElement).offsetWidth; dp.classList.add("pulse");
      return v;
    };
    num.addEventListener("input", () => { range.value = String(show(Number(num.value))); });
    num.addEventListener("change", () => { num.value = String(show(Number(num.value))); });
    range.addEventListener("input", () => { num.value = String(show(Number(range.value))); });
    show(149);
    const c = checkAll();
    el.querySelector(".div-check")!.textContent = `checked exhaustively just now: ${f(c.exact)} / ${f(c.checked)} exact`;
  },
  unmount() {
    if (root) root.innerHTML = "";
    root = undefined;
  },
};
export default exp;
