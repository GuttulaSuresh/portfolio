---
project: "01"
summary: Owning one car's lidar platform work, from an early pilot all the way to production.
contribution: I solely owned the platform work from the early pilot to production. I implemented the HIL setup, integrated it with the custom ECU, scaled it from one rig to multiple systems, and supported it until the EX90 went into production.
title: Volvo EX90 lidar, from pilot to production
layer: about
order: 2
experiment: car
draft: true
---
## Trigger
A lidar on the roof of a production car needs a platform behind it long before the car reaches a showroom.

## Question
How do you take a lidar program from an early pilot all the way to a car customers can buy?

## Why it was interesting
It was the full development cycle on one program: the same work had to hold up from the first pilot, through development, to production and the market.

## Approach
Start from the early pilot, reproduce the vehicle's setup on a HIL bench wired to the custom ECU, then scale that same setup from one rig to multiple systems so it could carry the program through development to production.

## Tech and architecture
HIL stations reproducing the vehicle setup, the customer's custom ECU, CANoe and Vector tooling for flashing and calibrating the lidar, and VLANs with Wireshark for the sensor network.

## Challenges
(your words)

## Discoveries
(your words)

## Next
(your words)
