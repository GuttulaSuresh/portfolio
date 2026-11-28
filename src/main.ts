import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import { mountGauge } from "./shell/gauge";
import { mountSignalLine } from "./shell/signal-line";
import { initThemeToggle } from "./shell/theme";
import { startReveal } from "./shell/reveal";

const toggle = document.querySelector<HTMLElement>(".theme-toggle");
if (toggle) initThemeToggle(toggle);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const nav = document.querySelector<HTMLElement>("nav.gauge");
const sections = [...document.querySelectorAll<HTMLElement>("section.layer")];
if (nav) mountGauge(nav, sections);
const line = document.querySelector<HTMLElement>(".signal-line");
if (line) mountSignalLine(line, reducedMotion);
startReveal(document, reducedMotion);
// Stagger the credit names.
document.querySelectorAll<HTMLElement>(".credit-names").forEach((ul) => [...ul.children].forEach((li, i) => (li as HTMLElement).style.setProperty("--i", String(i))));
import { startLoader } from "./experiments/loader";
import { registry } from "./experiments/registry";
// Experiments wait until the page has painted and the browser is idle, so text and layout arrive first.
const whenIdle = (fn: () => void) =>
  "requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200);
const begin = () => whenIdle(() => startLoader(document, registry));
if (document.readyState === "complete") begin();
else addEventListener("load", begin, { once: true });
