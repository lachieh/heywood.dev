// The page the recorder films: one clip, alone, at the size and time the recorder sets.
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { PIXEL_RATIO, type Clip } from "./clip";
import { clock, placeAnimations } from "./page-clock";

const CLIPS = import.meta.glob<Clip>("../../posts/*/video/*.tsx", { import: "default" });

/** What the recorder calls, over the browser's debugging protocol. */
export interface Stage {
  clips(): string[];
  open(name: string): Promise<{ width: number; height: number; fps: number; seconds: number }>;
  /** Loads the styles of every component on the page and waits for the fonts they use. */
  dress(): Promise<void>;
  seek(ms: number): Promise<void>;
}

const nameOf = (file: string) =>
  file.replace("../../posts/", "").replace("/video/", "/").slice(0, -4);

/** Lets React's queued work run: its scheduler uses message channels, which stay on real time. */
const settle = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => resolve();
    port2.postMessage(null);
  });

function Drawn({ onDrawn }: { onDrawn: () => void }) {
  useEffect(onDrawn, [onDrawn]);
  return null;
}

let render: ((t: number) => void) | undefined;
const sheet = document.head.appendChild(document.createElement("style"));

const stage: Stage = {
  clips: () => Object.keys(CLIPS).map(nameOf).sort(),
  async open(name) {
    const file = Object.keys(CLIPS).find((each) => nameOf(each) === name);
    if (file === undefined) throw new Error(`No clip is named ${name}.`);
    const clip = await CLIPS[file]!();
    const element = document.getElementById("stage")!;
    element.style.width = `${clip.frame.width / PIXEL_RATIO}px`;
    element.style.height = `${clip.frame.height / PIXEL_RATIO}px`;
    element.style.overflow = "hidden";
    await new Promise<void>((resolve, reject) => {
      const root = createRoot(element, { onUncaughtError: reject });
      render = (t) =>
        root.render(
          <>
            <clip.Scene t={t} />
            <Drawn onDrawn={resolve} />
          </>,
        );
      render(0);
    });
    return { ...clip.frame, fps: clip.fps, seconds: clip.seconds };
  },
  async dress() {
    sheet.textContent = await (await fetch("/virtual:stylex.css", { cache: "no-store" })).text();
    await settle();
    await document.fonts.ready;
  },
  async seek(ms) {
    clock.advanceTo(ms);
    flushSync(() => render!(ms / 1000));
    await settle();
    await settle();
    placeAnimations();
  },
};

Object.assign(window, { recordingStage: stage });
