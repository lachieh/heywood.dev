import * as stylex from "@stylexjs/stylex";
import { color } from "@heywood.dev/ui/tokens/color.stylex";
import { useEffect, useRef } from "react";

const SIZE = 48;
const TRACK = "M 24 8 H 40 V 40 H 8 V 8 Z";
const PERIOD_MS = 2400;
const NOTHING_DRAWN = "0 1";
const SAMPLES = 120;
const BOUNCES = 3;

const appear = stylex.keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });

const styles = stylex.create({
  loader: {
    position: "absolute",
    zIndex: 1,
    top: "50%",
    left: "50%",
    width: SIZE,
    height: SIZE,
    marginTop: SIZE / -2,
    marginLeft: SIZE / -2,
    backgroundColor: color.paper,
    pointerEvents: "none",
    animationName: { default: appear, "@media (prefers-reduced-motion: reduce)": "none" },
    animationDuration: "200ms",
    animationTimingFunction: "ease-out",
  },
  line: {
    fill: "none",
    stroke: color.ink,
    strokeWidth: 2,
    strokeDasharray: { default: NOTHING_DRAWN, "@media (prefers-reduced-motion: reduce)": "none" },
  },
  dot: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 6,
    height: 6,
    backgroundColor: color.signal,
    offsetPath: `path("${TRACK}")`,
    offsetRotate: "0deg",
    offsetDistance: "0%",
  },
});

const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
const between = (x: number, from: number, to: number) =>
  easeInOut(Math.min(1, Math.max(0, (x - from) / (to - from))));

export function ends(x: number): { tail: number; head: number } {
  const grow = between(x, 0, 0.6);
  const close = between(x, 0.6, 1);
  return { tail: 0.15 * grow + 0.85 * close, head: 0.8 * grow + 0.2 * close };
}

export const bounce = (x: number) => (1 - Math.cos(2 * Math.PI * BOUNCES * x)) / 2;

export function Loader() {
  const line = useRef<SVGPathElement>(null);
  const dot = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (line.current === null || dot.current === null) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const samples = Array.from({ length: SAMPLES + 1 }, (_, index) => {
      const x = index / SAMPLES;
      return { ...ends(x), at: bounce(x) };
    });
    const timing = { duration: PERIOD_MS, iterations: Infinity };
    const drawing = line.current.animate(
      samples.map(({ tail, head }) => ({
        strokeDasharray: `${head - tail} ${1 - (head - tail)}`,
        strokeDashoffset: -tail,
      })),
      timing,
    );
    const riding = dot.current.animate(
      samples.map(({ tail, head, at }) => ({
        offsetDistance: `${(tail + (head - tail) * at) * 100}%`,
      })),
      timing,
    );
    return () => {
      drawing.cancel();
      riding.cancel();
    };
  }, []);

  return (
    <div {...stylex.props(styles.loader)} aria-hidden="true">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <path {...stylex.props(styles.line)} ref={line} d={TRACK} pathLength={1} />
      </svg>
      <span {...stylex.props(styles.dot)} ref={dot} />
    </div>
  );
}
