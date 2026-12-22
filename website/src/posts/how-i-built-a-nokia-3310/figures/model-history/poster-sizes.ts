/** A poster's width over its height: the stage's camera framing the phone, with room each side. */
export const POSTER_ASPECT = 3 / 4;

/** The widths each version's poster is rendered at, in pixels. */
export const POSTER_WIDTHS = [360, 600, 840, 1080, 1440] as const;

/** The inline placeholder's width: drawn at `LQIP_SOURCE_WIDTH`, scaled down, blurred on the page. */
export const LQIP_WIDTH = 24;
export const LQIP_SOURCE_WIDTH = 240;

export const POSTER_FORMATS = [
  { extension: "webp", type: "image/webp", quality: 0.82 },
  { extension: "jpg", type: "image/jpeg", quality: 0.86 },
] as const;

export type PosterFormat = (typeof POSTER_FORMATS)[number];

export const posterHeight = (width: number) => Math.round(width / POSTER_ASPECT);

export const posterFile = (id: string, width: number, format: PosterFormat) =>
  `${id}-${width}.${format.extension}`;

export const lqipFile = (id: string) => `${id}-lqip.webp`;
