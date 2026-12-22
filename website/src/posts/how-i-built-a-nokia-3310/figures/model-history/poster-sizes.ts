export const POSTER_ASPECT = 3 / 4;

export const POSTER_WIDTHS = [360, 600, 840, 1080, 1440] as const;

export const LQIP_WIDTH = 24;
export const LQIP_SOURCE_WIDTH = 240;

export interface PosterFormat {
  readonly extension: "webp" | "jpg";
  readonly type: string;
  readonly quality: number;
}

export const POSTER_SOURCE_FORMATS: readonly PosterFormat[] = [
  { extension: "webp", type: "image/webp", quality: 0.82 },
];
export const POSTER_FALLBACK_FORMAT: PosterFormat = {
  extension: "jpg",
  type: "image/jpeg",
  quality: 0.86,
};
export const POSTER_FORMATS = [...POSTER_SOURCE_FORMATS, POSTER_FALLBACK_FORMAT];

export const posterHeight = (width: number) => Math.round(width / POSTER_ASPECT);

export const posterFile = (id: string, width: number, format: PosterFormat) =>
  `${id}-${width}.${format.extension}`;

export const lqipFile = (id: string) => `${id}-lqip.webp`;
