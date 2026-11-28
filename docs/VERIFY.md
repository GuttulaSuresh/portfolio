# Verification record (2026-11-27)

All checks ran on the principal's Intel i9 Mac, against `bun run build` + `vite preview` unless noted. Headless Chrome was read as text only (DOM state, timings, errors), never by viewing screenshots.

## Lighthouse 12.8.2

| | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Mobile (simulated 4G, 4x CPU) | 93 | 100 | 100 | 100 | 1.4 s | 0 | 300 ms |
| Desktop | 100 | 100 | 100 | 100 | 0.3 s | 0 | 30 ms |

Mobile before starting experiments on idle was 67 (LCP 5.3 s); see commit "perf: budgets, a11y and seo pass".

## JS budgets (gzipped)

First load 2.3 KB (budget 120 KB). Largest lazy chunk, Three.js points renderer, 120.5 KB (budget 250 KB). `tests/budget.test.ts` re-checks on every `bun test`.

## Screen use (dev server, `probe-layout.ts`)

| Width | Content width used | Largest empty gap |
|---|---|---|
| 1440 px | 86 % | 0.15 screens |
| 2560 px | 82 % | 0.15 screens |
| 375 px | 91 % | 0.15 screens |

## Behaviour (`probe-*.ts`)

- Pipeline: 1440 px full scan 71,955 points, 19 boxes; 375 px light scan 18,217 points, 18 boxes.
- Sorting game: mouse drag (1440 px) and touch drag (375 px) place chips; keys 1/2/3 + Enter work.
- Rope and pumpkin: mouse and touch flings animate, then 0 frames at rest; the pumpkin smashes.
- Keyboard only: 24 distinct controls reachable, all with a visible focus outline.
- Reduced motion: every experiment still mounts; 0 animation frames while idle.
- JavaScript off: name, 6 layers, 56 story headings and gauge links all in the HTML.
- No horizontal scroll at any width; no console errors.

## Not verified

- **How it looks.** No one has looked at a screenshot. The principal asked to be asked before images are sent.
- **The live github-place image in headless Chrome.** Val Town's CDN returns 403 to the HeadlessChrome user agent. A normal request returns 200 with a valid SVG, and the offline fallback works. Check it in a real browser.
