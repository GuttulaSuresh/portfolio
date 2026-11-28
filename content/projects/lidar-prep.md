---
project: "03"
project_title: lidar-prep
part: 2 of 3
summary: The preprocessing pipeline, live in your browser.
title: lidar-prep
layer: points
order: 1
experiment: [pipeline, sort]
draft: true
---
## Trigger
A lidar spinning at 10 Hz gives you 100 ms per frame for everything. I wanted to see how much of that the standard preprocessing chain eats on one CPU core, and which parts of it really belong in hardware.

## Question
Which preprocessing stages belong in hardware, and which belong on a CPU?

## Why it was interesting
Every stage looks like "just some maths on points", but they have very different shapes. Crop and voxel are regular streaming work, ground fitting is wide and parallel, and clustering is irregular neighbour searches with data-dependent memory access.

## Approach
Cast a synthetic forward-facing scan of a street (76,800 rays against cars, people, poles and walls), keep the ground truth for every point, run crop → voxel → ground → cluster → boxes, and time every stage. The scan above is the same idea, recast live in your browser.

## Tech and architecture
Python, NumPy and scikit-learn for the pipeline, a three.js viewer, and tests that grade each stage against ground truth. This page runs a TypeScript port of the same pipeline in a Web Worker, checked against the Python output (crop and voxel exact, 24 of 24 clusters).

## Challenges
Walls break into several clusters where parked cars shadow them, as real scans do. Small, distant people sometimes end up as "object" because the class guess is size-only.

## Discoveries
On the reference run the chain took 284 ms, nearly three frames' worth, before any tracking or planning. Clustering alone was 142 ms. Ground recall was 99.9 % against ground truth.

## Next
Put the voxel hash-and-average step into on-chip memory, and run the pipeline on a real PandaSet frame.

Personal project, made on my own time with my own equipment. It uses no employer or former-employer data, code, documents, tools or hardware, and it isn't affiliated with or endorsed by any company.
