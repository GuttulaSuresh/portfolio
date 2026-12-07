---
project: "09"
summary: Drag something to the edge of one laptop's screen and it lands on the laptop next to it. Or pinch to grab and open your hand to drop.
title: AirCopy
layer: surface
order: 5
repo: https://github.com/GuttulaSuresh/aircopy
draft: true
images:
  - src: img/aircopy/connect.jpg
    alt: A blue-violet glow along the right edge of the screen and a "Connected to Laptop-B" card as two laptops pair up
  - src: img/aircopy/sending.jpg
    alt: A drop card at the screen edge with a progress bar while a folder is sent to the other laptop
  - src: img/aircopy/ready-to-paste.jpg
    alt: A "Ready to paste" card on the receiving laptop's facing edge
  - src: img/aircopy/dashboard.jpg
    alt: The AirCopy dashboard's Devices tab, showing a paired demo laptop
---
## Trigger
Moving a link, a screenshot or a folder from my Mac to the Windows laptop beside it meant emailing myself or pasting it into a chat. The two machines sit side by side, so they should act like one desk.

## Question
Can two computers share a clipboard as naturally as two halves of one screen, with a drag to the edge or a hand gesture in front of the webcam, and still be safe enough to trust with real content?

## Why it was interesting
It touches every layer at once: computer vision for the gestures, native clipboard APIs on each OS, zero-config networking, real cryptography, and an overlay that has to feel calm rather than flashy.

## Approach
Each computer runs a small agent. Pair the two once with a code or a QR code, then tell AirCopy which side of the screen the other laptop sits on. Drag files, folders, text or images to that edge and a drop card opens; let go and it arrives on the other laptop, ready to paste. With the camera on, a pinch grabs the current selection and an open hand drops it on the other machine. An open hand only drops if the camera saw a closed hand first, so waving never pastes by accident.

## Tech and architecture
A Python agent with FastAPI, MediaPipe hand landmarks, native clipboard bindings for Windows, macOS and Linux, and mDNS discovery on the local network. Every transfer is end-to-end encrypted with AES-256-GCM, using keys from X25519 key agreement, and goes only to paired devices. The edge glow and drop cards are drawn with PySide6, and a React and TypeScript dashboard handles pairing, screen edges, gestures and privacy settings.

## Challenges
Making gestures reliable meant debouncing, cooldowns and a release step instead of reacting to single frames. Each OS stores rich text, images and files on the clipboard differently. Secrets needed care too: passwords, keys and card numbers ask for confirmation before they leave, and the shared clipboard never sends them automatically.

## Discoveries
Animation works best when it is honest: every glow and card is triggered by a real event, nothing plays on a timer, and the overlay draws nothing when idle. The project ships with 130 tests, and the whole flow can be tried on one machine with two simulated agents.

## Next
(your words)
