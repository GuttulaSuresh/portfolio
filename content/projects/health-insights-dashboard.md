---
project: "08"
summary: Blood test results explained in plain language, entirely on your device.
title: Health Insights Dashboard
layer: surface
order: 4
repo: https://github.com/GuttulaSuresh/health-insights-dashboard
draft: true
images:
  - src: img/health/overview.jpg
    alt: Overview tab of the Health Insights Dashboard, showing synthetic sample data for Jane Doe
  - src: img/health/trends.jpg
    alt: Trends tab with lab results plotted against the lab reference range (synthetic sample data)
  - src: img/health/top-foods.jpg
    alt: Top foods tab scored from USDA nutrient data (synthetic sample data)
  - src: img/health/meal-plan.jpg
    alt: Seven-day meal plan built from the best-scoring meals (synthetic sample data)
---
## Trigger
Lab reports are dense and hard to read in context. I wanted a way to make sense of my own and my family's results without sending them anywhere.

## Question
Can a dashboard explain blood test results in plain language, track them over time and suggest foods, while running entirely on the device?

## Why it was interesting
Health data is about as private as data gets, so the hard constraint was no backend, no account and no API key, and still being genuinely useful.

## Approach
Read lab results from JSON, CSV or text-based PDFs in the browser, compare each value with the reference range the lab printed, and group related results into findings (LDL, non-HDL and total cholesterol together). High, low and in range come only from the lab's own range.

## Tech and architecture
A React app that runs on your device. Food suggestions are computed offline from bundled USDA nutrient data (SR28, public domain): 125 foods and 80 meals, each scored per serving, with the numbers shown behind every suggestion. An optional small language model runs in the browser with WebGPU and is off by default.

## Challenges
Keeping each person's records strictly separate: profiles are created from the name printed on a report, and records for one person are never mixed with another's.

## Discoveries
Deterministic rules go a long way. Status comes only from the lab's range, trends use real history only, and a single measurement is labeled as a baseline.

## Next
(your words)

Educational software. It does not diagnose, treat or replace a healthcare professional.
