# Project inventory (2026-11-27)

Made before reorganising the page into numbered projects, so no work gets dropped when grouping.
Source for every row: the content file named, plus the principal's own statements recorded in
`tests/fixtures/sources/`. Nothing here is invented.

| No. | Project | Content file(s) | Layer | Visuals and interactions | Source of facts |
|---|---|---|---|---|---|
| 01 | Volvo EX90 lidar, from pilot to production | `volvo-ex90.md` | About | rotatable 3D car with roof lidar and scan | principal's statement (2026-11-27) |
| 02 | Mercedes-Benz E-Class and S-Class ADAS, with NVIDIA | `mercedes-adas.md` | About | none (highlight card) | principal's statement (2026-11-27) |
| 03 | lidar-prep, part 1 of 3: what a lidar returns | `photon-sensor.md` | Photon | beams / noise / dropout sliders | lidar-prep README |
| 03 | lidar-prep, part 2 of 3: the preprocessing pipeline | `lidar-prep.md` | Points | live pipeline, stage keys 1-5, timing bars, hardware sorting game | lidar-prep README |
| 03 | lidar-prep, part 3 of 3: the front end in open hardware | `lidar-prep-hw.md` | Silicon | divide-by-15 datapath, synthesis stat tiles | lidar-prep README |
| 04 | mac-graph | `mac-graph.md` | System | synthetic file graph | principal memory / PROJECTS |
| 05 | MyDangle | `mydangle.md` | Surface | rope-physics charm | mydangle README |
| 06 | Drishti | `drishti.md` | Surface | smashable pumpkin | drishti README |
| 07 | github-place | `github-place.md` | Surface | live shared canvas, offline fallback | github-place README + place.ts |
| 08 | Health Insights Dashboard | `health-insights-dashboard.md` | Surface | four screenshots (synthetic sample data) | repo README + description |

Not projects, kept as they are: the opening and intro scenes (`about.md`), the skills credits
(`skills.md`) and the closing note (`next.md`).

Grouping decision: lidar-prep is one initiative spread across three layers (sensor, perception,
silicon). It keeps its three places in the page's layer structure and is numbered as one project
in three parts, so the layout is unchanged.

Section mapping used on the page (labels only; the underlying content keys stay the same):

| Shown as | Content section |
|---|---|
| Overview | Trigger |
| Objective | Question |
| Technical challenge | Why it was interesting |
| My contribution | `contribution` in the front matter, only where the principal stated it |
| Engineering approach | Approach |
| Technology stack | Tech and architecture |
| Challenges | Challenges |
| Outcome and learnings | Discoveries |
| What's next | Next |

Empty "(your words)" sections stay hidden until the principal writes them.
