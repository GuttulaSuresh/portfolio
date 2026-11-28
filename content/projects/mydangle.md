---
project: "05"
summary: A charm hanging from the top of the screen, with real rope physics.
title: MyDangle
layer: surface
order: 1
repo: https://github.com/GuttulaSuresh/mydangle
experiment: rope
draft: true
---
## Trigger
A charm hanging from a car mirror, but on my screen: something small and alive at the top of the desktop.

## Question
How little physics does it take to make a hanging charm feel real when you grab it and flick it?

## Why it was interesting
A rope that looks right is mostly about the details: a weighted end, a pull that follows your hand without snapping to it, and momentum that survives a flick.

## Approach
A segmented rope with a weighted charm, a spring-damper pull toward the mouse, and flick momentum on release. The version above is a small web rebuild of the same idea: grab the lemon and fling it.

## Tech and architecture
Swift and AppKit, a macOS menu-bar app, fully offline with no packages and no server. Each version is a tagged commit, so you can see how it grew.

## Challenges
Making it a good desktop citizen: launch at login, and pausing the physics on lock and sleep so it doesn't burn battery.

## Discoveries
v1.5 was the turning point: an 18-node segmented rope, a weighted charm, a spring-damper mouse pull and flick momentum.

## Next
(your words)
