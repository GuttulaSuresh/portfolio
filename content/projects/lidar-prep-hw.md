---
project: "03"
project_title: lidar-prep
part: 3 of 3
summary: The front end in open FPGA hardware.
title: The lidar front end, in open hardware
layer: silicon
order: 1
experiment: [stream, divider]
draft: true
---
## Trigger
Crop and voxel came out as streaming work: per point, regular, no memory reuse. If that's true, they should run in FPGA logic at sensor line rate, before the data ever reaches main memory. I wanted to prove the first half of it.

## Question
Can the crop test and the 15 cm voxel index run one point per clock on a small open FPGA, bit-exact with the Python version?

## Why it was interesting
The obvious circuit needs a divider, which is big and slow. The interesting part is getting the same answer without one, and proving it's exact for every possible input rather than for the inputs I happened to test.

## Approach
One point goes in per clock as signed 16-bit centimetres, and one clock later it comes out with a keep flag and its voxel index. The division by 15 becomes a bias, a multiply by a fixed reciprocal and a shift, which costs one 17×17 multiply per axis: a single DSP block.

## Tech and architecture
Amaranth HDL (Python) for the hardware, simulated against the Python pipeline. Yosys and nextpnr for synthesis and place and route on a Lattice ECP5, all installed with pip as WebAssembly wheels (YoWASP). No vendor IDE or licence involved.

## Challenges
Only the per-point voxel index is in hardware. The hash-and-average step needs on-chip memory, and the clock figure uses unconstrained pins, so it's a logic-speed estimate, not a board result.

## Discoveries
93.3 MHz is about 93 million points per second at one point per clock. A 64-beam spinning lidar produces low millions of points per second, so one small open FPGA could run this front end for many sensors at once.

## Next
The hash-and-average step in on-chip memory, then a real board bring-up.

Personal project, made on my own time with my own equipment. It uses no employer or former-employer data, code, documents, tools or hardware, and it isn't affiliated with or endorsed by any company.
