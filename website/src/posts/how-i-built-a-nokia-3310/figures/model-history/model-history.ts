// The phone's 3D model as it stood at each step, each exported from that commit's <Nokia3310>
// (shapes, materials, LCD, keys as it assembled them) to a GLB with its lights on and the stock
// standby screen (nokia-os golden standby/idle) on its LCD; the CGTrader mesh is the file itself,
// before any of that, so it has no screen to light. The lights and camera are the stage's, which
// haven't changed. The figure names them by version only, never by date.
import { POSTER_FORMATS, POSTER_WIDTHS, lqipFile, posterFile } from "./poster-sizes";

export interface ModelVersion {
  readonly id: string;
  readonly detail: string;
  readonly url: string;
  /** The commit the model was exported from. */
  readonly commit: string;
  /** The version as the stage first draws it, for the stage to show until it has. */
  readonly poster: Poster;
}

export interface Poster {
  /** `srcset`s by MIME type, best first; the last is the `<img>`'s own. */
  readonly sources: readonly { readonly type: string; readonly srcSet: string }[];
  /** A few pixels of the poster, inline, to blur while it loads. */
  readonly placeholder: string;
}

const FILES = import.meta.glob<string>("./models/*.glb", {
  eager: true,
  query: "?url",
  import: "default",
});

const POSTERS = import.meta.glob<string>("./posters/*.{webp,jpg}", {
  eager: true,
  query: "?url",
  import: "default",
});

const PLACEHOLDERS = import.meta.glob<string>("./posters/*-lqip.webp", {
  eager: true,
  query: "?inline",
  import: "default",
});

function at(file: string): string {
  const url = FILES[`./models/${file}.glb`];
  if (url === undefined) throw new Error(`models/${file}.glb is missing.`);
  return url;
}

// A poster not rendered yet is left out rather than failing the page; the tests require them all.
function poster(id: string): Poster {
  return {
    sources: POSTER_FORMATS.map((format) => ({
      type: format.type,
      srcSet: POSTER_WIDTHS.flatMap((width) => {
        const url = POSTERS[`./posters/${posterFile(id, width, format)}`];
        return url === undefined ? [] : [`${url} ${width}w`];
      }).join(", "),
    })),
    placeholder: PLACEHOLDERS[`./posters/${lqipFile(id)}`] ?? "",
  };
}

function version(entry: Omit<ModelVersion, "poster">): ModelVersion {
  return { ...entry, poster: poster(entry.id) };
}

export const MODEL_VERSIONS: readonly ModelVersion[] = [
  version({
    id: "procedural",
    detail: "This is the kind of artwork that doesn't even make the fridge door. Sorry, Opus.",
    url: at("1-procedural"),
    commit: "7f7f6711",
  }),
  version({
    id: "sketchfab",
    detail: "I purchased a model from SketchFab but the surface looked like polygon soup.",
    url: at("2-sketchfab"),
    commit: "08f6bf3e",
  }),
  version({
    id: "traced",
    detail:
      "This time Fable 5 gave it a go and even had more accurate reference images. Still no dice.",
    url: at("3-procedural-v2"),
    commit: "d54ec894",
  }),
  version({
    id: "purchased",
    detail:
      "Purchased a second model hoping for better topology. Better, but still needed some work.",
    url: at("4-purchased"),
    commit: "e43c487b",
  }),
  version({
    id: "assembled",
    detail: "Added real button text, made some material refinements. Now we're getting somewhere.",
    url: at("5-assembled"),
    commit: "19ec3abf",
  }),
  version({
    id: "lcd-lights",
    detail:
      "Added some lighting and asked for some manual controls to better adjust the LCD position.",
    url: at("6-lcd-lights"),
    commit: "a1643c32",
  }),
  version({
    id: "finish",
    detail: "Refined the materials and adjusted some more of the lighting effects.",
    url: at("7-finish"),
    commit: "2d79fed2",
  }),
  version({
    id: "current",
    detail:
      "Recreated the button text from a more accurate vector reference, and refined lighting.",
    url: at("8-current"),
    commit: "1edfd099",
  }),
];
