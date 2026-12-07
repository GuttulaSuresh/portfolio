# Suresh Guttula · portfolio

**Live:** https://guttulasuresh.github.io/portfolio/

From sensor to silicon: one page that follows a lidar return from the light a sensor fires, through point clouds and an open FPGA front end, to the software people touch. Most of the projects run live in the browser.

## Projects

1. Volvo EX90 lidar, from pilot to production
2. Mercedes-Benz E-Class and S-Class ADAS, with NVIDIA
3. lidar-prep: what a lidar returns, the preprocessing pipeline, and the front end in open hardware ([repo](https://github.com/GuttulaSuresh/lidar-prep))
4. mac-graph
5. MyDangle ([repo](https://github.com/GuttulaSuresh/mydangle))
6. Drishti ([repo](https://github.com/GuttulaSuresh/drishti))
7. github-place
8. Health Insights Dashboard ([repo](https://github.com/GuttulaSuresh/health-insights-dashboard))
9. AirCopy ([repo](https://github.com/GuttulaSuresh/aircopy))

## Built with

Vite, TypeScript and Three.js; a static site with no backend. The lidar pipeline is a TypeScript port of lidar-prep, running in a Web Worker and tested against the Python original.

    bun install
    bun run dev      # http://127.0.0.1:5173
    bun test
    bun run build    # static site in dist/

How to add a project or an interactive piece: `docs/ADDING.md`.

## Credits

3D car: "Car Concept" by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, CC BY 4.0 (logos removed). Fonts: Inter and JetBrains Mono, SIL Open Font License.
