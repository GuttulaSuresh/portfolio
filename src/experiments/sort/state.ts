import { HW_FIT } from "../../pipeline/hwfit";

export type StageId = keyof typeof HW_FIT;
export type BinId = "streaming" | "parallel" | "cpu";

/** The three classes exactly as lidar-prep's README names them. */
export const BINS: { id: BinId; key: string; label: string; about: string; bestFor: string }[] = [
  {
    id: "streaming", key: "1", label: "streaming logic (FPGA)",
    about: "Fixed circuits that handle each point the moment it arrives, at the sensor's own rate, before anything is written to memory.",
    bestFor: "the same small, regular job on every point, with nothing to look back at.",
  },
  {
    id: "parallel", key: "2", label: "parallel accelerator (FPGA / DSP / GPU)",
    about: "Hundreds or thousands of arithmetic units doing the same maths at once on data already in memory: FPGA DSP blocks, a DSP chip, or a GPU.",
    bestFor: "one big job that splits into many identical, independent pieces.",
  },
  {
    id: "cpu", key: "3", label: "CPU",
    about: "A few fast, general-purpose cores with large caches and good branch prediction.",
    bestFor: "irregular, branchy work where the next memory access depends on the last result.",
  },
];
export const STAGE_IDS = Object.keys(HW_FIT) as StageId[];

export const answerBin = (stage: StageId): BinId => BINS.find((b) => b.label === HW_FIT[stage][0])!.id;

export interface State { placed: Partial<Record<StageId, BinId>> }
export type Action =
  | { type: "place"; stage: StageId; bin: BinId }
  | { type: "reset" };

export const initial = (): State => ({ placed: {} });

/** No scoring anywhere: my calls are always on show, so the game is place-and-compare. */
export function reduce(s: State, a: Action): State {
  switch (a.type) {
    case "place": return { ...s, placed: { ...s.placed, [a.stage]: a.bin } };
    case "reset": return initial();
  }
}
