import type { ComponentType } from "react";

/** Output sizes in pixels. A reel's split screen keeps `reelTop` for the artifact. */
export const FRAME = {
  portrait: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
  wide: { width: 1920, height: 1080 },
  reel: { width: 1080, height: 1920 },
  reelTop: { width: 1080, height: 960 },
} as const;

/** Output pixels per CSS pixel: a 1080-pixel frame lays out as a 540-pixel page. */
export const PIXEL_RATIO = 2;

/**
 * A short video, the default export of `src/posts/<slug>/video/<name>.tsx`. `Scene` draws the frame
 * at `t` seconds. A figure inside it that keeps its own time runs on the same clock.
 * A clip that needs data loads it with a top-level `await`, so its first frame is complete.
 */
export interface Clip {
  readonly frame: { readonly width: number; readonly height: number };
  readonly seconds: number;
  readonly fps: number;
  readonly Scene: ComponentType<{ t: number }>;
}
