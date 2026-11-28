import { GlobalRegistrator } from "@happy-dom/global-registrator";
GlobalRegistrator.register();
import { test, expect, afterAll } from "bun:test";
import { scrollFriendly } from "../src/lib/scroll-friendly";
afterAll(() => GlobalRegistrator.unregister());

// Review fix 2: 3D views must not take over page scroll.
const setup = () => {
  const canvas = document.createElement("canvas");
  document.body.append(canvas);
  const controls = { enableZoom: true, target: { x: 0, y: 0, z: 0 }, object: { position: { x: 0, y: 0, z: 10 } }, update() {} };
  scrollFriendly(canvas, controls as any);
  return { canvas, controls };
};

test("plain wheel scrolls the page", () => {
  const { canvas, controls } = setup();
  expect(controls.enableZoom).toBe(false);
  const ev = new WheelEvent("wheel", { deltaY: 100, cancelable: true });
  canvas.dispatchEvent(ev);
  expect(ev.defaultPrevented).toBe(false);
});

test("ctrl or cmd + wheel zooms the view instead", () => {
  const { canvas, controls } = setup();
  const ev = new WheelEvent("wheel", { deltaY: 100, cancelable: true });
  Object.defineProperty(ev, "ctrlKey", { value: true }); // happy-dom's WheelEvent drops ctrlKey from the init dict
  canvas.dispatchEvent(ev);
  expect(ev.defaultPrevented).toBe(true);
  expect(controls.object.position.z).toBeGreaterThan(10);
});

test("vertical touch swipes stay with the page", () => {
  const { canvas } = setup();
  expect(canvas.style.touchAction).toBe("pan-y");
});
