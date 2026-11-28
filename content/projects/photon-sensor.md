---
project: "03"
project_title: lidar-prep
part: 1 of 3
summary: From raw lidar returns to objects to an open FPGA front end. Which work belongs in hardware?
title: What a lidar actually returns
layer: photon
order: 1
kind: note
experiment: photon
draft: true
---
A lidar fires short pulses of light and times how long each one takes to come back. Every return is one point: a direction and a distance. Clean demos hide what the raw stream really looks like, so here it is, from the same synthetic street the rest of this page uses.

Pull the sliders. Fewer beams and the street turns into stripes. More range noise and edges go soft. More dropout and surfaces get holes. The orange points are stray returns from dust, rain and multipath, which every stage downstream has to survive.
