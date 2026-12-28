import {
  POSTER_FALLBACK_FORMAT,
  POSTER_SOURCE_FORMATS,
  POSTER_WIDTHS,
  lqipFile,
  posterFile,
  type PosterFormat,
} from "./poster-sizes";
import { VERSIONS, type Version } from "./versions";

export interface ModelVersion extends Version {
  readonly poster: Poster;
}

export interface Poster {
  readonly sources: readonly { readonly type: string; readonly srcSet: string }[];
  readonly fallback: string;
  readonly placeholder: string;
}

const POSTERS = import.meta.glob<string>(["./posters/*.{webp,jpg}", "!./posters/*-lqip.webp"], {
  eager: true,
  query: "?no-inline",
  import: "default",
});

const PLACEHOLDERS = import.meta.glob<string>("./posters/*-lqip.webp", {
  eager: true,
  query: "?inline",
  import: "default",
});

function rendered(files: Record<string, string>, file: string): string {
  const url = files[`./posters/${file}`];
  if (url === undefined) {
    throw new Error(
      `posters/${file} is missing. With the dev server running, run \`vp run website#posters\`, and again after changing a model, the stage's studio or camera, or a poster size.`,
    );
  }
  return url;
}

const srcSet = (id: string, format: PosterFormat) =>
  POSTER_WIDTHS.map(
    (width) => `${rendered(POSTERS, posterFile(id, width, format))} ${width}w`,
  ).join(", ");

export const MODEL_VERSIONS: readonly ModelVersion[] = VERSIONS.map((version) => ({
  ...version,
  poster: {
    sources: POSTER_SOURCE_FORMATS.map((format) => ({
      type: format.type,
      srcSet: srcSet(version.id, format),
    })),
    fallback: srcSet(version.id, POSTER_FALLBACK_FORMAT),
    placeholder: rendered(PLACEHOLDERS, lqipFile(version.id)),
  },
}));
