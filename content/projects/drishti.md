---
project: "06"
summary: A floating ritual pumpkin that follows you and smashes at the bottom of the screen.
title: Drishti
layer: surface
order: 2
repo: https://github.com/GuttulaSuresh/drishti
experiment: pumpkin
draft: true
---
## Trigger
The drishti ritual for warding off the evil eye: a pumpkin with burning camphor. I wanted it floating over whatever is on my screen.

## Question
Can a ritual object become a desktop toy that still feels like the ritual: it follows you, and it ends by breaking?

## Why it was interesting
The ending is the point. Bring the pumpkin down to the bottom of the screen and it has to smash in a way that feels physical, then settle, fade, and let the app quit.

## Approach
A floating overlay above every window. Touch the pumpkin with the mouse and it follows the pointer; take it to the bottom and it shatters. Above is a light web version: touch it, then drag it down.

## Tech and architecture
Swift with SpriteKit for native physics: shell fragments and seeds bounce and settle. Fully offline, built by a double-click script.

## Challenges
Moving from an HTML preview in a native wrapper (v4.0) to real SpriteKit physics (v5.0), then a compile fix for the shard physics body (v5.1).

## Discoveries
v5.2 added a live flickering camphor flame, smoke and embers, plus a faster, more accurate mouse follow.

## Next
(your words)
