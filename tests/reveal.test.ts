import { GlobalRegistrator } from "@happy-dom/global-registrator";
GlobalRegistrator.register();
import { test, expect, afterAll, beforeEach } from "bun:test";
import { startReveal } from "../src/shell/reveal";
afterAll(() => GlobalRegistrator.unregister());

class FakeIO { static last: FakeIO; els: Element[] = []; constructor(public cb: IntersectionObserverCallback) { FakeIO.last = this; } observe(e: Element) { this.els.push(e); } unobserve(e: Element) { this.els = this.els.filter((x) => x !== e); } disconnect() {} }
beforeEach(() => { (globalThis as any).IntersectionObserver = FakeIO; document.body.innerHTML = `<p data-reveal>one</p><p data-reveal>two</p>`; });
const items = () => [...document.querySelectorAll("[data-reveal]")];

test("items reveal when they scroll into view, and stay revealed", () => {
  startReveal(document, false);
  expect(items().some((e) => e.classList.contains("in"))).toBe(false);
  FakeIO.last.cb([{ target: items()[0], isIntersecting: true } as any], FakeIO.last as any);
  expect(items()[0].classList.contains("in")).toBe(true);
  expect(items()[1].classList.contains("in")).toBe(false);
  expect(FakeIO.last.els).not.toContain(items()[0]);
});

test("reduced motion shows everything at once", () => {
  startReveal(document, true);
  expect(items().every((e) => e.classList.contains("in"))).toBe(true);
});
