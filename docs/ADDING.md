# Adding to Signal Path

## A new project (no code)

Add one file, `content/projects/<slug>.md`:

```markdown
---
title: My project
layer: surface        # photon | points | silicon | system | surface | next
order: 5              # position within the layer
repo: https://github.com/GuttulaSuresh/my-project   # optional
experiment: rope      # optional: one id or a list, e.g. [pipeline, sort]
draft: true           # shows a "draft" badge until you remove it
---
## Trigger
## Question
## Why it was interesting
## Approach
## Tech and architecture
## Challenges
## Discoveries
## Next
```

All eight headings are required; the build stops with a clear error if one is missing. For a short explainer with no story sections, add `kind: note` and write free Markdown instead.

`bun test` also checks that every number you write appears in one of the READMEs in `tests/fixtures/sources/`. Add your project's README there when you add the project.

## A new experiment (code)

1. Create `src/experiments/<id>/index.ts` that default-exports an `Experiment` (`src/experiments/contract.ts`):
   - `mount(el, { reducedMotion, quality })` draws into `el`.
   - `unmount()` must stop every animation loop and free GPU resources.
   - Under `reducedMotion`, nothing should animate on its own.
   - Only run a frame loop while something is moving.
2. Add one line to `src/experiments/registry.ts`: `<id>: () => import("./<id>/index"),`
3. Reference it from a project with `experiment: <id>`.

The loader mounts it when its section comes within 600 px of the screen, unmounts it a screen away or when the tab is hidden, and keeps the section's text visible if it fails.

## Checks

    bun test                       # unit tests, content guards, JS size budgets
    bun run dev                    # http://127.0.0.1:5173
    bun scripts/probe-layout.ts http://127.0.0.1:5173/   # screen use and gaps (text only)
    bun scripts/probe-a11y.ts http://127.0.0.1:5173/     # keyboard, reduced motion, JS off

The `scripts/probe-*.ts` files drive headless Chrome and print page state as text. Neither they nor the tests take screenshots to show anyone.
