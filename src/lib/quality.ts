export interface DeviceInfo { cores?: number; width: number; memory?: number }

/** "low" on phones and weaker machines; drives point counts and pixel ratio. */
export function detectQuality(d: DeviceInfo = {
  cores: navigator.hardwareConcurrency,
  width: window.innerWidth,
  memory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
}): "high" | "low" {
  if (d.width < 720) return "low";
  if (d.cores !== undefined && d.cores <= 4) return "low";
  if (d.memory !== undefined && d.memory <= 4) return "low";
  return "high";
}
