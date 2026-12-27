export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/** Where the share image of the page at `path` is: `/games/snake` → `/og/games-snake.png`. */
export function shareImagePath(path: string): string {
  return `/og/${path === "/" ? "home" : path.slice(1).replaceAll("/", "-")}.png`;
}
