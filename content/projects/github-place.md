---
project: "07"
summary: A shared pixel canvas living inside a GitHub profile README.
title: github-place
layer: surface
order: 3
experiment: place
draft: true
---
## Trigger
I wanted something on my GitHub profile that people could touch, not just read.

## Question
Can a static README hold a shared, clickable canvas that everyone paints together?

## Why it was interesting
A README can only show images and links. GitHub loads README images through its camo proxy, so the image never sees who's looking at it.

## Approach
The README shows one SVG image wrapped in a link to a tap endpoint. A click opens it with the click position, the square gets painted (or a colour picked from the palette strip), and the browser goes back to the profile. GitHub re-fetches the SVG, so everyone sees the same canvas.

## Tech and architecture
One val on Val Town's free tier: an HTTP handler that renders the SVG and stores the canvas in the val's SQLite. Locally the same handler runs under Bun with an in-memory database for tests.

## Challenges
Since the image can't know who's looking, there's one brush colour for everyone, the same trade-off as other profile canvases like it.

## Discoveries
A tiny server and a single image are enough to make a profile feel alive.

## Next
(your words)
