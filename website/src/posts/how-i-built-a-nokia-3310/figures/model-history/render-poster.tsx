// Runs in a browser on the dev server, driven by render-posters.ts: one version's still, drawn by the
// stage's own studio, model and camera, then flattened onto the page's paper.
import * as stylex from "@stylexjs/stylex";
import { color } from "@heywood.dev/ui/tokens/color.stylex";
import { createRoot, extend } from "@react-three/fiber";
import { Suspense, useEffect } from "react";
import { AmbientLight, DirectionalLight, Group } from "three";
import { MODEL_VERSIONS } from "./model-history";
import { CAMERA, Model, Studio } from "./ModelStage";
import { POSTER_FORMATS, posterHeight } from "./poster-sizes";

// <Canvas> registers three's classes for JSX itself; a bare root needs the studio's and model's.
extend({ AmbientLight, DirectionalLight, Group });

/** Every version, for the script to ask after. */
export const VERSION_IDS = MODEL_VERSIONS.map((version) => version.id);

const styles = stylex.create({ paper: { backgroundColor: color.paper } });

function paper(): string {
  const probe = document.createElement("div");
  const { className } = stylex.props(styles.paper);
  if (className !== undefined) probe.className = className;
  document.body.append(probe);
  const fill = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return fill;
}

function Drawn({ onDrawn }: { onDrawn: () => void }) {
  useEffect(onDrawn, [onDrawn]);
  return null;
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/**
 * Draws a version's poster `width` pixels wide and returns it as a data URL, scaled down to
 * `outputWidth` when that is given.
 */
export async function renderPoster(
  id: string,
  width: number,
  extension: (typeof POSTER_FORMATS)[number]["extension"],
  outputWidth = width,
): Promise<string> {
  const version = MODEL_VERSIONS.find((each) => each.id === id);
  const format = POSTER_FORMATS.find((each) => each.extension === extension);
  if (version === undefined || format === undefined)
    throw new Error(`No poster ${id}.${extension}`);
  const height = posterHeight(width);
  const scene = document.createElement("canvas");
  scene.width = width;
  scene.height = height;
  const root = createRoot(scene);
  try {
    await root.configure({
      size: { width, height, top: 0, left: 0 },
      dpr: 1,
      camera: { ...CAMERA, position: [...CAMERA.position] },
      gl: { preserveDrawingBuffer: true },
    });
    await new Promise<void>((resolve) => {
      root.render(
        <Suspense fallback={null}>
          <Studio />
          <Model version={version} />
          <Drawn onDrawn={resolve} />
        </Suspense>,
      );
    });
    // The first frame after the model mounts is the one with it in.
    await nextFrame();
    await nextFrame();
    const flat = document.createElement("canvas");
    flat.width = outputWidth;
    flat.height = posterHeight(outputWidth);
    const context = flat.getContext("2d");
    if (context === null) throw new Error("No 2D context.");
    context.fillStyle = paper();
    context.fillRect(0, 0, flat.width, flat.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(scene, 0, 0, flat.width, flat.height);
    return flat.toDataURL(format.type, format.quality);
  } finally {
    root.unmount();
  }
}
