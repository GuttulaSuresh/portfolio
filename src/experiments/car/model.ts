// A stylised SUV with a roof-line lidar, drawn for this page. Not an official model of any car.
// Car frame: x forward, y left, z up, metres.
export const CAR_NOTE = "Stand-in car, not an official Volvo model: \u201cCar Concept\u201d by Eric Chadwick / Darmstadt Graphics Group, CC BY 4.0 (logos removed). Lidar and scan added for this page.";
export const LIDAR_MOUNT: [number, number, number] = [1.05, 0, 1.86]; // front edge of the roof
const FOV = (60 * Math.PI) / 180;

/** Points of a forward lidar fan at time t (seconds): rings of returns that travel outward and repeat. */
export function scanFan(t: number, n = 1800, mount: readonly [number, number, number] = LIDAR_MOUNT): Float32Array {
  const out = new Float32Array(n * 3);
  const cols = 90, rows = Math.max(1, Math.floor(n / cols));
  for (let i = 0; i < n; i++) {
    const c = i % cols, r = Math.floor(i / cols) % rows;
    const az = -FOV + (2 * FOV * c) / (cols - 1);
    const phase = (r / rows + t * 0.35) % 1; // each row is a ring moving away from the car
    const dist = 2 + phase * 22;
    out[3 * i] = mount[0] + Math.cos(az) * dist;
    out[3 * i + 1] = mount[1] + Math.sin(az) * dist;
    out[3 * i + 2] = 0.02;
  }
  return out;
}
