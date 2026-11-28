---
project: "04"
summary: A whole Mac as one connected graph, built to stay offline and private.
title: mac-graph
layer: system
order: 1
experiment: graph
draft: true
---
## Trigger
I wanted to see my whole Mac at once: every folder and file as one connected thing, not a list in a Finder window.

## Question
What does a whole computer look like as a single graph, and can it be built to stay fully offline and private?

## Why it was interesting
A disk is a huge tree, and most tools only show you one branch at a time. Drawn as one graph, the big folders and the clutter jump out immediately.

## Approach
Scan names and sizes only, never file contents, and leave sensitive folders out. Then draw the result as an interactive 3D graph alongside live system info like free disk space, processor and graphics.

## Tech and architecture
Bun and TypeScript, served only on localhost, with no outside requests. It opens with one click from the Dock.

## Challenges
Keeping it private: names and metadata only, excluded folders, and nothing leaves the machine. The graph above uses made-up names and sizes for the same reason.

## Discoveries
Seeing the whole thing at once changes how you think about a disk. It stops being a filing cabinet and becomes a shape.

## Next
(your words)
