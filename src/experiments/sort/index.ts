import type { Experiment } from "../contract";
import { BINS, STAGE_IDS, answerBin, initial, reduce, type Action, type BinId, type StageId, type State } from "./state";
import { HW_FIT } from "../../pipeline/hwfit";

let root: HTMLElement | undefined;
let cleanup: (() => void) | undefined;
// Kept across mounts so a tab switch or scrolling away doesn't wipe the visitor's placements.
let saved: State = initial();

const binLabel = (id: BinId) => BINS.find((b) => b.id === id)!.label;

function render(el: HTMLElement, s: State) {
  const chip = (id: StageId) =>
    `<button type="button" class="chip mono" data-chip="${id}" tabindex="0" aria-label="${id}. Press 1, 2 or 3 to place it.">${id}</button>`;
  const unplaced = STAGE_IDS.filter((id) => !s.placed[id]);
  // My calls are always visible; placing a chip adds a line comparing the visitor's pick with mine.
  const calls = STAGE_IDS.map((id) => {
    const mine = answerBin(id), theirs = s.placed[id];
    const yours = theirs ? `<span class="yours">You put it in ${binLabel(theirs)}${theirs === mine ? ", same as me." : "."}</span> ` : "";
    return `<li class="revealed" data-call="${id}"><b class="mono">${id}</b> → <span class="call">${HW_FIT[id][0]}</span><br><span class="why">${yours}My reasoning: ${HW_FIT[id][1]}.</span></li>`;
  }).join("");
  el.innerHTML = `
    <div class="sort">
      <p class="sort-intro">Where would you put each stage? Drag a chip into a bin, or focus it and press 1, 2 or 3. My calls are below, so you can compare as you go.</p>
      <div class="tray" data-bin="">${unplaced.map(chip).join("") || `<span class="muted">all placed</span>`}</div>
      <div class="bins">${BINS.map((b) => `
        <div class="bin" data-bin="${b.id}"><p class="bin-label mono"><span>${b.key}</span> ${b.label}</p>
          <p class="bin-about">${b.about} <b>Best for:</b> ${b.bestFor}</p>
          <div class="bin-drop">${STAGE_IDS.filter((id) => s.placed[id] === b.id).map(chip).join("")}</div></div>`).join("")}
      </div>
      <h4 class="calls-title">My calls</h4>
      <ul class="reveals">${calls}</ul>
      <div class="sort-actions"><button type="button" class="sort-reset">start over</button></div>
      <p class="sort-note">These calls come from the shape of the work, not from a vendor benchmark.</p>
    </div>`;
}

const exp: Experiment = {
  mount(el) {
    root = el;
    let s = saved;
    let focusChip: StageId | undefined;
    const dispatch = (a: Action) => {
      s = saved = reduce(s, a);
      render(el, s);
      if (focusChip) el.querySelector<HTMLElement>(`[data-chip="${focusChip}"]`)?.focus();
    };
    render(el, s);

    const onClick = (e: Event) => {
      const t = e.target as HTMLElement;
      if (t.closest(".sort-reset")) dispatch({ type: "reset" });
    };
    const onKey = (e: KeyboardEvent) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>("[data-chip]");
      if (!c) return;
      const stage = c.dataset.chip as StageId;
      const bin = BINS.find((b) => b.key === e.key);
      if (bin) { e.preventDefault(); focusChip = stage; dispatch({ type: "place", stage, bin: bin.id }); }
    };

    // Pointer drag: only the chip captures the pointer, so the page still scrolls everywhere else.
    let drag: { stage: StageId; chip: HTMLElement; x0: number; y0: number; moved: boolean } | undefined;
    const onDown = (e: PointerEvent) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>("[data-chip]");
      if (!c) return;
      drag = { stage: c.dataset.chip as StageId, chip: c, x0: e.clientX, y0: e.clientY, moved: false };
      c.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      drag.chip.style.transform = `translate(${dx}px, ${dy}px)`;
      drag.chip.classList.add("dragging");
    };
    const onUp = (e: PointerEvent) => {
      if (!drag) return;
      const d = drag; drag = undefined;
      d.chip.style.transform = "";
      d.chip.classList.remove("dragging");
      if (!d.moved) return;
      d.chip.style.visibility = "hidden";
      const under = document.elementFromPoint?.(e.clientX, e.clientY)?.closest<HTMLElement>(".bin");
      d.chip.style.visibility = "";
      if (under?.dataset.bin) { focusChip = undefined; dispatch({ type: "place", stage: d.stage, bin: under.dataset.bin as BinId }); }
    };

    el.addEventListener("click", onClick);
    el.addEventListener("keydown", onKey);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    cleanup = () => {
      el.removeEventListener("click", onClick);
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  },
  unmount() {
    cleanup?.();
    if (root) root.innerHTML = "";
    root = cleanup = undefined;
  },
};
export default exp;
