import * as stylex from "@stylexjs/stylex";
import { color } from "@heywood.dev/ui/tokens/color.stylex";
import { createRoot, extend } from "@react-three/fiber";
import { Suspense, useEffect } from "react";
import { AmbientLight, DirectionalLight, Group } from "three";
import { VERSIONS } from "./versions";
import { CAMERA, Model, Studio } from "./ModelStage";
import { POSTER_FORMATS, posterHeight, type PosterFormat } from "./poster-sizes";

// <Canvas> registers three's classes for JSX itself; a bare root needs the studio's and model's.
extend({ AmbientLight, DirectionalLight, Group });

export const VERSION_IDS = VERSIONS.map((version) => version.id);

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
const afterModelDrawn = async () => {
  await nextFrame();
  await nextFrame();
};

export async function renderPoster(
  id: string,
  width: number,
  extension: PosterFormat["extension"],
  outputWidth = width,
): Promise<string> {
  const version = VERSIONS.find((each) => each.id === id);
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
    await afterModelDrawn();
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
