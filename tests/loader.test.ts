import { GlobalRegistrator } from "@happy-dom/global-registrator";
GlobalRegistrator.register();
import { test, expect, afterAll, beforeEach } from "bun:test";
import { startLoader } from "../src/experiments/loader";
import type { Experiment, MountOptions } from "../src/experiments/contract";
import { detectQuality } from "../src/lib/quality";
afterAll(() => GlobalRegistrator.unregister());

// Fake IntersectionObserver: tests fire entries by hand.
class FakeIO {
  static all: FakeIO[] = [];
  els: Element[] = [];
  constructor(public cb: IntersectionObserverCallback, public opts: IntersectionObserverInit = {}) { FakeIO.all.push(this); }
  observe(el: Element) { this.els.push(el); }
  unobserve() {}
  disconnect() {}
}
const fire = (kind: "near" | "far", el: Element, isIntersecting: boolean) => {
  const io = FakeIO.all.find((o) => o.opts.rootMargin === (kind === "near" ? "600px 0px" : "100% 0px"))!;
  io.cb([{ target: el, isIntersecting } as IntersectionObserverEntry], io as unknown as IntersectionObserver);
};
const tick = () => new Promise((r) => setTimeout(r, 0));

function spy(throws = false) {
  const log: string[] = [];
  let opts: MountOptions | undefined;
  const exp: Experiment = {
    mount(el, o) { if (throws) throw new Error("no webgl"); opts = o; log.push("mount"); el.textContent = "live"; },
    unmount() { log.push("unmount"); },
  };
  return { log, exp, opts: () => opts };
}

beforeEach(() => {
  FakeIO.all = [];
  (globalThis as any).IntersectionObserver = FakeIO;
  document.body.innerHTML = `<div class="exp-host" data-host="demo"><figure class="exp-static">still</figure></div>`;
});
const host = () => document.querySelector<HTMLElement>("[data-host]")!;

test("mounts when host intersects", async () => {
  const s = spy();
  startLoader(document, { demo: async () => ({ default: s.exp }) });
  expect(s.log).toEqual([]);
  fire("near", host(), true); await tick();
  expect(s.log).toEqual(["mount"]);
});

test("unmount is called when section leaves viewport", async () => {
  const s = spy();
  startLoader(document, { demo: async () => ({ default: s.exp }) });
  fire("near", host(), true); await tick();
  fire("far", host(), false); await tick();
  expect(s.log).toEqual(["mount", "unmount"]);
});

test("unmount is called on visibilitychange hidden", async () => {
  const s = spy();
  startLoader(document, { demo: async () => ({ default: s.exp }) });
  fire("near", host(), true); await tick();
  Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
  document.dispatchEvent(new Event("visibilitychange")); await tick();
  expect(s.log).toEqual(["mount", "unmount"]);
  Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  document.dispatchEvent(new Event("visibilitychange")); await tick();
  expect(s.log).toEqual(["mount", "unmount", "mount"]);
});

test("fallback renders when mount throws", async () => {
  const s = spy(true);
  startLoader(document, { demo: async () => ({ default: s.exp }) });
  fire("near", host(), true); await tick();
  expect(host().classList.contains("exp-fallback")).toBe(true);
  expect(host().querySelector(".exp-static")).not.toBeNull();
  expect(host().querySelector(".exp-live")).toBeNull();
});

test("fallback renders when the module fails to load", async () => {
  startLoader(document, { demo: () => Promise.reject(new Error("chunk 404")) });
  fire("near", host(), true); await tick();
  expect(host().classList.contains("exp-fallback")).toBe(true);
});

test("reducedMotion passed from matchMedia", async () => {
  const real = window.matchMedia;
  (window as any).matchMedia = (q: string) => ({ matches: q.includes("reduce"), media: q });
  const s = spy();
  startLoader(document, { demo: async () => ({ default: s.exp }) });
  fire("near", host(), true); await tick();
  expect(s.opts()!.reducedMotion).toBe(true);
  (window as any).matchMedia = real;
});

test("detectQuality is low on small or weak devices", () => {
  expect(detectQuality({ cores: 8, width: 375, memory: 8 })).toBe("low");
  expect(detectQuality({ cores: 4, width: 1440, memory: 8 })).toBe("low");
  expect(detectQuality({ cores: 8, width: 1440, memory: 4 })).toBe("low");
  expect(detectQuality({ cores: 8, width: 1440, memory: 8 })).toBe("high");
  expect(detectQuality({ cores: 8, width: 1440 })).toBe("high");
});

// Review fix 1: on screens shorter than 600 px the "far" zone sits inside the "near" zone.
test("short viewport: remounts after scrolling past and back", async () => {
  const s = spy();
  startLoader(document, { demo: async () => ({ default: s.exp }) });
  fire("near", host(), true); await tick();
  fire("far", host(), false); await tick();
  fire("far", host(), true); await tick(); // back inside one (short) viewport, still inside 600 px
  expect(s.log).toEqual(["mount", "unmount", "mount"]);
});

test("short viewport: a host inside the far zone mounts even if near never re-fires", async () => {
  const s = spy();
  startLoader(document, { demo: async () => ({ default: s.exp }) });
  fire("far", host(), true); await tick();
  expect(s.log).toEqual(["mount"]);
});

// Review fix 3: an experiment can report failure later (lost WebGL context); the loader cleans up and shows the fallback.
test("onFail after mount unmounts and shows the static fallback", async () => {
  const log: string[] = [];
  let fail: (() => void) | undefined;
  const exp: Experiment = { mount(el, o) { fail = o.onFail; el.textContent = "live"; log.push("mount"); }, unmount() { log.push("unmount"); } };
  startLoader(document, { demo: async () => ({ default: exp }) });
  fire("near", host(), true); await tick();
  fail!(); await tick();
  expect(log).toEqual(["mount", "unmount"]);
  expect(host().classList.contains("exp-fallback")).toBe(true);
  expect(host().querySelector(".exp-live")).toBeNull();
});

test("a mount that throws partway still gets unmounted", async () => {
  const log: string[] = [];
  const exp: Experiment = { mount() { log.push("mount"); throw new Error("Worker blocked"); }, unmount() { log.push("unmount"); } };
  startLoader(document, { demo: async () => ({ default: exp }) });
  fire("near", host(), true); await tick();
  expect(log).toEqual(["mount", "unmount"]);
});

// An async mount (e.g. a model still downloading) that breaks only because it was unmounted mid-load
// must not leave the section stuck on its fallback: it should remount when scrolled back.
test("an async mount interrupted by scrolling away does not become a permanent fallback", async () => {
  const log: string[] = [];
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  let calls = 0;
  const exp: Experiment = {
    async mount(el) {
      calls++;
      log.push("mount");
      if (calls === 1) { await gate; if (!el.isConnected) throw new Error("element gone"); }
      el.textContent = "live";
    },
    unmount() { log.push("unmount"); },
  };
  startLoader(document, { demo: async () => ({ default: exp }) });
  fire("near", host(), true); await tick();
  fire("far", host(), false); await tick();     // scrolled away while still loading
  release(); await tick(); await tick();
  expect(host().classList.contains("exp-fallback")).toBe(false);
  fire("near", host(), true); await tick(); await tick();
  expect(host().classList.contains("exp-mounted")).toBe(true);
});

// Unloading a section far above must not collapse it, or the page jumps under the reader.
test("unmount keeps the section's height so the page doesn't jump", async () => {
  const s = spy();
  startLoader(document, { demo: async () => ({ default: s.exp }) });
  fire("near", host(), true); await tick();
  Object.defineProperty(host(), "offsetHeight", { value: 640, configurable: true });
  fire("far", host(), false); await tick();
  expect(host().style.minHeight).toBe("640px");
});
