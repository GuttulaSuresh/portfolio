export interface MountOptions {
  reducedMotion: boolean;
  quality: "high" | "low";
  /** Call when the experiment breaks after mounting (e.g. a lost WebGL context); the loader unmounts it and shows the static fallback. */
  onFail?: () => void;
}

/** Every interactive piece implements this. `mount` draws into `el`; `unmount` must stop all loops and free GPU resources. */
export interface Experiment {
  mount(el: HTMLElement, opts: MountOptions): void | Promise<void>;
  unmount(): void;
}

export type Registry = Record<string, () => Promise<{ default: Experiment }>>;
