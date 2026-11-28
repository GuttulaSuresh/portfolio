import type { Experiment, MountOptions, Registry } from "./contract";
import { detectQuality } from "../lib/quality";

interface Slot { host: HTMLElement; id: string; near: boolean; live?: HTMLElement; exp?: Experiment; failed: boolean; busy?: Promise<void>; cancelled?: boolean }

/**
 * Mounts each `[data-host]` experiment when it comes within 600 px of the viewport, and unmounts it when it is
 * more than one viewport away or the tab is hidden. A failed load or mount leaves the host's static content in
 * place and adds `exp-fallback`. Returns a stop function.
 */
export function startLoader(root: Document, registry: Registry): () => void {
  const opts = (s: Slot): MountOptions => ({
    reducedMotion: !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    quality: detectQuality(),
    onFail: () => fail(s),
  });
  const slots = new Map<Element, Slot>();
  // Phones keep fewer WebGL scenes alive at once: mount closer to the screen, unmount sooner after leaving it.
  // iOS Safari reloads the tab or drops WebGL contexts when several heavy scenes hold memory together.
  const phone = (window.innerWidth || 1024) < 720;

  const fail = (s: Slot) => {
    s.failed = true;
    try { s.exp?.unmount(); } catch { /* already broken; just clean up */ }
    s.live?.remove();
    s.live = undefined;
    s.exp = undefined;
    s.host.classList.add("exp-fallback");
  };

  const mount = (s: Slot) => {
    if (s.failed || s.live || s.busy || root.visibilityState === "hidden") return;
    const loader = registry[s.id];
    if (!loader) return fail(s);
    s.cancelled = false;
    s.busy = (async () => {
      try {
        const exp = (await loader()).default;
        if (!s.near || root.visibilityState === "hidden") return;
        const live = root.createElement("div");
        live.className = "exp-live";
        s.host.append(live);
        s.live = live;
        s.exp = exp;
        await exp.mount(live, opts(s));
        if (s.exp === exp) s.host.classList.add("exp-mounted");
      } catch {
        // Only a real failure counts: an error from a mount we already cancelled (scrolled away mid-load) does not.
        if (!s.cancelled) fail(s);
      } finally {
        s.busy = undefined;
        // Scrolled back while the cancelled load was finishing: mount again now.
        if (s.cancelled && s.near && !s.live && !s.failed && root.visibilityState !== "hidden") mount(s);
      }
    })();
  };

  const unmount = (s: Slot) => {
    if (s.busy) s.cancelled = true; // a mount in flight is now cancelled, not failed
    if (!s.exp) return;
    // Hold the space it took, so content below doesn't jump up while the reader is scrolling.
    if (s.host.offsetHeight > 0) s.host.style.minHeight = `${s.host.offsetHeight}px`;
    try { s.exp.unmount(); } catch { /* an unmount error must not break the page */ }
    s.live?.remove();
    s.live = undefined;
    s.exp = undefined;
    s.host.classList.remove("exp-mounted");
  };

  const near = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const s = slots.get(e.target);
      if (s && e.isIntersecting) { s.near = true; mount(s); }
    }
  }, { rootMargin: phone ? "200px 0px" : "600px 0px" });
  const far = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const s = slots.get(e.target);
      if (!s) continue;
      // On screens shorter than 600 px this zone sits inside the near zone, so it must mount too.
      if (e.isIntersecting) { s.near = true; mount(s); }
      else { s.near = false; unmount(s); }
    }
  }, { rootMargin: phone ? "50% 0px" : "100% 0px" });

  for (const host of root.querySelectorAll<HTMLElement>("[data-host]")) {
    slots.set(host, { host, id: host.dataset.host!, near: false, failed: false });
    near.observe(host);
    far.observe(host);
  }

  const onVisibility = () => {
    for (const s of slots.values()) {
      if (root.visibilityState === "hidden") unmount(s);
      else if (s.near) mount(s);
    }
  };
  root.addEventListener("visibilitychange", onVisibility);

  return () => {
    near.disconnect();
    far.disconnect();
    root.removeEventListener("visibilitychange", onVisibility);
    for (const s of slots.values()) unmount(s);
  };
}
