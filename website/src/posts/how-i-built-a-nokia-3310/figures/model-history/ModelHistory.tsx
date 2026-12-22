import * as stylex from "@stylexjs/stylex";
import { color } from "@heywood.dev/ui/tokens/color.stylex";
import { font } from "@heywood.dev/ui/tokens/font.stylex";
import { media, page } from "@heywood.dev/ui/tokens/rhythm.stylex";
import { focus } from "@heywood.dev/ui/tokens/focus";
import { versionStop } from "./model-history.stylex";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { StageBoundary } from "@heywood.dev/browser-phone/StageBoundary";
import { hasWebGL } from "../../../../features/phone/webgl";
import { FullWidthViewport } from "@heywood.dev/ui/layout/FullWidthViewport";
import { MODEL_VERSIONS, type ModelVersion } from "./model-history";
import { POSTER_ASPECT } from "./poster-sizes";
import { Figure } from "@heywood.dev/ui/figures/Figure";

// The loader's line: a square inset from the loader's edge, open at the top so it has two ends.
const LOADER_SIZE = 48;
const LOADER_TRACK = "M 24 8.5 H 39.5 V 39.5 H 8.5 V 8.5 H 20.5";
const LOADER_PERIOD = "1.4s";

const draw = stylex.keyframes({ from: { strokeDashoffset: 1 }, to: { strokeDashoffset: 0 } });
const ride = stylex.keyframes({ from: { offsetDistance: "0%" }, to: { offsetDistance: "100%" } });
const appear = stylex.keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });

const styles = stylex.create({
  // The figure pins for a run of scrolling; the ruler travels under the here mark.
  travel: {
    // Leave room for the last version and its focus ring on narrow screens.
    "--stop": {
      default: "13rem",
      [media.narrow]: `min(11rem, calc(50vw - ${page.margin} - 1.375rem))`,
    },
    "--step": { default: "45svh", [media.narrow]: "40svh" },
    // Where the rule runs, down from the top of the ruler.
    "--rule": "2rem",
    height: "calc(100svh + var(--intervals) * var(--step))",
  },
  intervals: (count: number) => ({ "--intervals": count }),
  frame: {
    position: "sticky",
    top: 0,
    display: "grid",
    // The measure, rather than the ruler's full length, sets the frame's width.
    gridTemplateColumns: "minmax(0, 1fr)",
    gridTemplateRows: "minmax(0, 1fr) auto auto",
    gap: "0.5rem",
    height: "100svh",
    paddingTop: "1.5rem",
    paddingInline: 0,
    paddingBottom: "1.25rem",
  },
  stage: { position: "relative", minHeight: 0, overflow: "hidden" },
  // Each version's still: the stage's own first frame, until the stage has drawn that version.
  // Height-led like the camera, so it lines up with the canvas and crops the same way.
  poster: {
    position: "absolute",
    inset: 0,
    display: "flex",
    justifyContent: "center",
    visibility: "hidden",
    pointerEvents: "none",
  },
  posterShown: { visibility: "visible" },
  posterBox: {
    position: "relative",
    flexShrink: 0,
    height: "100%",
    overflow: "hidden",
    backgroundColor: color.paper,
  },
  aspect: (ratio: number) => ({ aspectRatio: ratio }),
  posterImage: {
    position: "absolute",
    inset: 0,
    display: "block",
    width: "100%",
    height: "100%",
  },
  // Over the still while its version's model loads: the line draws on behind the green square
  // and takes itself back as the square returns, end to end. Still under reduced motion.
  loader: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: LOADER_SIZE,
    height: LOADER_SIZE,
    marginTop: LOADER_SIZE / -2,
    marginLeft: LOADER_SIZE / -2,
    backgroundColor: color.paper,
    pointerEvents: "none",
    animationName: { default: appear, "@media (prefers-reduced-motion: reduce)": "none" },
    animationDuration: "200ms",
    animationTimingFunction: "ease-out",
  },
  loaderLine: {
    fill: "none",
    stroke: color.ink,
    strokeWidth: 1,
    strokeDasharray: 1,
    strokeDashoffset: 0,
    animationName: { default: draw, "@media (prefers-reduced-motion: reduce)": "none" },
    animationDuration: LOADER_PERIOD,
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
    animationDirection: "alternate",
  },
  loaderSquare: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 3,
    height: 3,
    backgroundColor: color.signal,
    offsetPath: `path("${LOADER_TRACK}")`,
    offsetRotate: "0deg",
    offsetDistance: "0%",
    animationName: { default: ride, "@media (prefers-reduced-motion: reduce)": "none" },
    animationDuration: LOADER_PERIOD,
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
    animationDirection: "alternate",
  },
  // The inline few pixels, blurred, until the poster itself has loaded over them.
  placeholder: { filter: "blur(12px)", transform: "scale(1.05)" },
  viewport: { backgroundColor: color.paper },
  ruler: {
    position: "relative",
    paddingBlock: "0.375rem",
    // The here mark, where the version on the stage stands.
    "::after": {
      content: '""',
      position: "absolute",
      top: "calc(0.375rem + var(--rule) - 3px)",
      left: "calc(50% - 3.5px)",
      width: 7,
      height: 7,
      backgroundColor: color.signal,
    },
  },
  track: {
    position: "relative",
    display: "flex",
    width: "max-content",
    marginLeft: "50%",
    transform: "translateX(calc(-1 * var(--at, 0) * var(--stop)))",
  },
  // The rule extends through the end marker, with four minor ticks per interval.
  rule: {
    position: "absolute",
    top: "var(--rule)",
    right: 0,
    left: 0,
    height: 6,
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: color.ink,
    backgroundImage: `repeating-linear-gradient(to right, ${color.hairline} 0 1px, transparent 1px calc(var(--stop) / 5))`,
  },
  end: {
    position: "absolute",
    top: "calc(var(--rule) - 5px)",
    left: "calc(100% - 5.5px)",
    width: 11,
    height: 11,
    borderRadius: "50%",
    backgroundColor: color.ink,
  },
  stop: {
    position: "relative",
    display: "grid",
    gridTemplateRows: "var(--rule) auto",
    justifyItems: "start",
    alignContent: "start",
    width: "var(--stop)",
    paddingTop: 0,
    paddingRight: "0.75rem",
    paddingBottom: "0.25rem",
    paddingLeft: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundPosition: "0px 0px",
    backgroundColor: "transparent",
    color: color.ink2,
    fontFamily: font.sans,
    fontSize: "1rem",
    fontWeight: 500,
    lineHeight: 1.3,
    fontKerning: "auto",
    textAlign: "left",
    cursor: "pointer",
    touchAction: "manipulation",
  },
  tick: {
    position: "absolute",
    top: "var(--rule)",
    left: 0,
    width: 1,
    height: 11,
    backgroundColor: color.ink,
  },
  number: {
    fontSize: "1.25rem",
    fontWeight: 600,
    lineHeight: 1,
    fontVariantNumeric: "tabular-nums",
  },
  detail: { marginTop: "1.125rem", fontSize: page.label, fontWeight: 400, lineHeight: 1.35 },
  selected: { color: color.ink },
  unselectedDetail: {
    color: { default: null, [stylex.when.ancestor(":hover", versionStop)]: color.ink },
    textDecorationLine: {
      default: null,
      [stylex.when.ancestor(":hover", versionStop)]: "underline",
    },
    textDecorationColor: {
      default: null,
      [stylex.when.ancestor(":hover", versionStop)]:
        `color-mix(in oklch, ${color.ink} 35%, transparent)`,
    },
    textDecorationThickness: {
      default: null,
      [stylex.when.ancestor(":hover", versionStop)]: "1px",
    },
    textUnderlineOffset: { default: null, [stylex.when.ancestor(":hover", versionStop)]: "0.22em" },
  },
  status: { minHeight: "1lh", color: color.ink2, fontSize: page.label, textAlign: "center" },
});

const loadStage = () => import("./ModelStage");
const ModelStage = lazy(loadStage);

type Stage = "waiting" | "loading" | "ready" | "failed";

// The ruler travels one more interval after the last version reaches the marker.
const INTERVALS = MODEL_VERSIONS.length;
const LAST = INTERVALS - 1;

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The phone's 3D model, version by version, along a ruler. The figure pins to the window and
 * scrolling on down travels the ruler sideways under the "here" mark: the version at the mark is on
 * the stage. Choosing a version on the ruler scrolls to it. The phone leans towards the pointer
 * and against the device's tilt. The models download once the page is idle; the stage mounts when
 * the figure nears the screen.
 */
export function ModelHistory({ caption }: { caption: ReactNode }) {
  return (
    <Figure caption={caption}>
      <ModelHistoryBody />
    </Figure>
  );
}

function ModelHistoryBody() {
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("waiting");
  const travelRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const stopsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const version = MODEL_VERSIONS[at]!;

  useEffect(() => {
    const travel = travelRef.current;
    if (travel === null) return;
    if (!hasWebGL()) {
      setStage("failed");
      return;
    }
    const preload = () => void loadStage().then((stage) => stage.preloadModels());
    const idle =
      typeof requestIdleCallback === "function"
        ? requestIdleCallback(preload, { timeout: 2000 })
        : undefined;
    const timer = idle === undefined ? setTimeout(preload, 200) : undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStage((now) => (now === "waiting" ? "loading" : now));
          observer.disconnect();
        }
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(travel);
    return () => {
      observer.disconnect();
      if (idle !== undefined) cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);

  // Where the scroll is along the figure's run, from the first tick to the end marker.
  useEffect(() => {
    const travel = travelRef.current;
    const frame = frameRef.current;
    if (travel === null || frame === null) return;
    let pending = 0;
    const measure = () => {
      pending = 0;
      const run = travel.offsetHeight - frame.offsetHeight;
      const top = travel.getBoundingClientRect().top;
      const along = run <= 0 ? 0 : Math.min(1, Math.max(0, -top / run));
      const position = along * INTERVALS;
      const passed = Math.min(LAST, Math.floor(position));
      const scroll = scrollY;
      // A fractional stop can land on the preceding pixel when the browser rounds scrollTo.
      const nextStop = Math.round(top + scroll + ((passed + 1) / INTERVALS) * run);
      travel.style.setProperty("--at", position.toFixed(4));
      setAt(run > 0 && passed < LAST && scroll >= nextStop ? passed + 1 : passed);
    };
    const onScroll = () => {
      if (pending === 0) pending = requestAnimationFrame(measure);
    };
    measure();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(pending);
    };
  }, []);

  const goTo = (index: number) => {
    const travel = travelRef.current;
    const frame = frameRef.current;
    if (travel === null || frame === null) return;
    const run = travel.offsetHeight - frame.offsetHeight;
    const top = travel.getBoundingClientRect().top + scrollY + (index / INTERVALS) * run;
    scrollTo({ top, behavior: still() ? "auto" : "smooth" });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    const to =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? LAST
          : step === 0
            ? null
            : Math.min(LAST, Math.max(0, at + step));
    if (to === null) return;
    event.preventDefault();
    goTo(to);
    // The ruler only moves with the scroll: it's clipped, so focus mustn't scroll it.
    stopsRef.current[to]?.focus({ preventScroll: true });
  };

  const onReady = useCallback((id: string) => {
    setShown(id);
    setStage("ready");
  }, []);

  const status =
    stage === "failed"
      ? "This browser can't draw the 3D phone, so these are stills."
      : shown === null
        ? "Loading the model…"
        : shown !== version.id
          ? "Loading…"
          : at === LAST
            ? ""
            : "Scroll on for the next version.";

  return (
    <div {...stylex.props(styles.travel, styles.intervals(INTERVALS))} ref={travelRef}>
      <div {...stylex.props(styles.frame)} ref={frameRef}>
        <div {...stylex.props(styles.stage)} aria-busy={shown !== version.id}>
          {MODEL_VERSIONS.map((each, index) => (
            <Poster
              key={each.id}
              version={each}
              number={index + 1}
              shown={index === at && shown !== each.id}
            />
          ))}
          {shown !== version.id && stage !== "failed" && <Loader />}
          {stage !== "waiting" && stage !== "failed" && (
            <StageBoundary onError={() => setStage("failed")}>
              <Suspense fallback={null}>
                <ModelStage version={version} onReady={onReady} />
              </Suspense>
            </StageBoundary>
          )}
        </div>
        <FullWidthViewport style={styles.viewport} mode="clip">
          <div {...stylex.props(styles.ruler)}>
            <div {...stylex.props(styles.track)} role="radiogroup" aria-label="Version">
              <span {...stylex.props(styles.rule)} data-post-content aria-hidden="true" />
              <span {...stylex.props(styles.end)} data-post-content aria-hidden="true" />
              {MODEL_VERSIONS.map((each, index) => (
                <button
                  key={each.id}
                  ref={(button) => {
                    stopsRef.current[index] = button;
                  }}
                  type="button"
                  role="radio"
                  {...stylex.props(versionStop, focus.ring, styles.stop)}
                  aria-checked={index === at}
                  aria-label={`Version ${index + 1}: ${each.detail}`}
                  tabIndex={index === at ? 0 : -1}
                  onClick={() => goTo(index)}
                  onKeyDown={onKeyDown}
                >
                  <span {...stylex.props(styles.tick)} data-post-content aria-hidden="true" />
                  <span
                    {...stylex.props(styles.number, index === at && styles.selected)}
                    data-post-content
                  >
                    v{index + 1}
                  </span>
                  <span
                    {...stylex.props(
                      styles.detail,
                      index === at ? styles.selected : styles.unselectedDetail,
                    )}
                    data-post-content
                  >
                    {each.detail}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </FullWidthViewport>
        <p {...stylex.props(styles.status)} role="status">
          {status}
        </p>
      </div>
    </div>
  );
}

/** About the stage's width on screen: the frame's height, less the ruler and status, at 3:4. */
const POSTER_SIZES = `calc((100svh - 13rem) * ${POSTER_ASPECT})`;

function Poster({
  version,
  number,
  shown,
}: {
  version: ModelVersion;
  number: number;
  shown: boolean;
}) {
  const { sources, placeholder } = version.poster;
  const fallback = sources.at(-1);
  return (
    <div {...stylex.props(styles.poster, shown && styles.posterShown)}>
      <div {...stylex.props(styles.posterBox, styles.aspect(POSTER_ASPECT))}>
        {placeholder !== "" && (
          <img
            {...stylex.props(styles.posterImage, styles.placeholder)}
            src={placeholder}
            alt=""
            aria-hidden="true"
          />
        )}
        <picture>
          {sources.slice(0, -1).map((source) => (
            <source
              key={source.type}
              type={source.type}
              srcSet={source.srcSet}
              sizes={POSTER_SIZES}
            />
          ))}
          <img
            {...stylex.props(styles.posterImage)}
            srcSet={fallback?.srcSet}
            sizes={POSTER_SIZES}
            alt={`The 3D phone, version ${number}.`}
            decoding="async"
          />
        </picture>
      </div>
    </div>
  );
}

function Loader() {
  return (
    <div {...stylex.props(styles.loader)} aria-hidden="true">
      <svg width={LOADER_SIZE} height={LOADER_SIZE} viewBox={`0 0 ${LOADER_SIZE} ${LOADER_SIZE}`}>
        <path {...stylex.props(styles.loaderLine)} d={LOADER_TRACK} pathLength={1} />
      </svg>
      <span {...stylex.props(styles.loaderSquare)} />
    </div>
  );
}
