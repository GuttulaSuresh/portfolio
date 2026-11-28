// lidar-prep hw/frontend.py: floor(v/15) without a divider circuit, for signed 16-bit centimetres.
//   floor(v/15) = ((v + 15·2185) · 69906 >> 20) − 2185
// The bias makes every input positive, then a multiply by a fixed reciprocal and a shift replace the division.
export const BIAS = 15 * 2185; // 32,775
export const MAGIC = 69906; // ≈ 2^20 / 15
export const SHIFT = 20;
export const OFFSET = 2185;
export const V_MIN = -32768, V_MAX = 32767;

export interface Step { label: string; expr: string; value: number }

/** The four hardware steps. The product reaches ~4.6 billion, past 32 bits, so this uses exact float maths, not JS `>>`. */
export function steps(v: number): Step[] {
  const biased = v + BIAS;
  const product = biased * MAGIC;
  const shifted = Math.floor(product / 2 ** SHIFT);
  return [
    { label: "add bias", expr: `${v} + ${BIAS}`, value: biased },
    { label: "multiply", expr: `${biased} × ${MAGIC}`, value: product },
    { label: "shift right 20", expr: `${product} >> ${SHIFT}`, value: shifted },
    { label: "remove offset", expr: `${shifted} − ${OFFSET}`, value: shifted - OFFSET },
  ];
}

export const voxelIndex = (v: number): number => steps(v)[3].value;

/** Every possible 16-bit input against true floor division. */
export function checkAll(): { checked: number; exact: number } {
  let exact = 0;
  for (let v = V_MIN; v <= V_MAX; v++) if (voxelIndex(v) === Math.floor(v / 15)) exact++;
  return { checked: V_MAX - V_MIN + 1, exact };
}
