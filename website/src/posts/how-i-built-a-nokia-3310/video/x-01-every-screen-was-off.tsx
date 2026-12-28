import * as stylex from "@stylexjs/stylex";
import { color } from "@heywood.dev/ui/tokens/color.stylex";
import { font } from "@heywood.dev/ui/tokens/font.stylex";
import { FRAME, type Clip } from "../../../features/recording/clip";
import { PixelLcd } from "../../../features/phone/components/Lcd";
import { COMPARISONS, goldenPixels, LCD_WIDTH } from "../figures/golden/manual-vs-golden";

const LCD_HEIGHT = 48;

/** The two screens, with the pixels that differ between them as one SVG path. */
const [messages, standby] = await Promise.all(
  COMPARISONS.map(async ({ label, golden, manual, load }) => {
    const captured = goldenPixels(await load(), golden);
    const differences = Array.from(manual, (pixel, index) =>
      pixel === captured[index]
        ? ""
        : `M${index % LCD_WIDTH} ${Math.floor(index / LCD_WIDTH)}h1v1h-1z`,
    ).join("");
    return { label, manual, captured, differences };
  }),
);

const styles = stylex.create({
  frame: {
    display: "grid",
    gridTemplateRows: "1fr auto auto",
    justifyItems: "center",
    height: "100%",
    padding: "30px",
    backgroundColor: color.paper,
    color: color.ink,
    fontFamily: font.sans,
  },
  headline: {
    width: "474px",
    fontSize: "64px",
    fontWeight: 600,
    lineHeight: 1,
    letterSpacing: "-0.025em",
    textWrap: "balance",
  },
  // 84 × 48 pixels at 5 × 6 CSS pixels each, so every LCD pixel is the same size in the video.
  exhibit: { position: "relative", width: "474px" },
  pane: { padding: "19px" },
  marks: { position: "absolute", top: "29px", left: "27px", width: "420px", height: "288px" },
  match: { fill: "#2b302a" },
  difference: { fill: color.signal },
  names: {
    display: "flex",
    justifyContent: "space-between",
    width: "474px",
    paddingTop: "14px",
    fontSize: "24px",
    fontWeight: 600,
  },
  name: (opacity: number) => ({ opacity }),
});

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));

interface Shot {
  readonly until: number;
  readonly screen: typeof standby;
  readonly headline: string;
  /** How far across the recreated screen reaches, from 0 to 1, `t` seconds into the shot. */
  readonly recreated: (t: number) => number;
  /** How strongly the differences are marked, from 0 to 1. */
  readonly marked: (t: number) => number;
}

const half = () => 0.5;
/** Rests on the recreated screen, wipes to the captured one, and rests there. */
const wipe = (t: number) => 1 - smooth((t - 0.6) / 2.6);
const hidden = () => 0;

const SHOTS: readonly Shot[] = [
  {
    until: 2,
    screen: standby,
    headline: "Every screen I recreated was off.",
    recreated: half,
    marked: () => 1,
  },
  {
    until: 6,
    screen: standby,
    headline: "Recreated from screenshots",
    recreated: wipe,
    marked: hidden,
  },
  {
    until: 8,
    screen: standby,
    headline: "Recreated from screenshots",
    recreated: half,
    marked: (t) => (t < 0.35 || t > 0.6 ? 1 : 0),
  },
  {
    until: 12,
    screen: messages,
    headline: "vs. the original firmware",
    recreated: wipe,
    marked: hidden,
  },
  {
    until: 14,
    screen: messages,
    headline: "Every screen I recreated was off.",
    recreated: half,
    marked: () => 1,
  },
];

function Scene({ t }: { t: number }) {
  const index = SHOTS.findIndex(({ until }) => t < until);
  const shot = SHOTS[index]!;
  const elapsed = t - (SHOTS[index - 1]?.until ?? 0);
  const { screen, headline } = shot;
  const column = Math.round(shot.recreated(elapsed) * LCD_WIDTH);
  const marked = shot.marked(elapsed);
  const pixels = screen.manual.map((pixel, at) =>
    at % LCD_WIDTH < column ? pixel : screen.captured[at]!,
  );
  return (
    <div {...stylex.props(styles.frame)}>
      <h1 {...stylex.props(styles.headline)}>{headline}</h1>
      <div {...stylex.props(styles.exhibit)}>
        <PixelLcd
          pixels={pixels}
          dividerPercent={(column / LCD_WIDTH) * 100}
          label={screen.label}
          paneStyle={styles.pane}
        />
        <svg
          viewBox={`0 0 ${LCD_WIDTH} ${LCD_HEIGHT}`}
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          opacity={marked}
          {...stylex.props(styles.marks)}
        >
          <rect width="100%" height="100%" opacity="0.72" {...stylex.props(styles.match)} />
          <path d={screen.differences} {...stylex.props(styles.difference)} />
        </svg>
      </div>
      <p {...stylex.props(styles.names)}>
        <span {...stylex.props(styles.name(column > 0 ? 1 : 0.25))}>Recreated</span>
        <span {...stylex.props(styles.name(column < LCD_WIDTH ? 1 : 0.25))}>Captured</span>
      </p>
    </div>
  );
}

export default { frame: FRAME.portrait, seconds: 14, fps: 60, Scene } satisfies Clip;
