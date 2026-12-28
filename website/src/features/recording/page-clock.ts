// Replaces the page's clock. The stage loads this before any module that could read the time.
import { ManualClock } from "./clock";

export const clock = new ManualClock();
const epoch = Date.now();

Object.assign(window, {
  setTimeout: clock.setTimeout,
  setInterval: clock.setInterval,
  clearTimeout: clock.clearTimer,
  clearInterval: clock.clearTimer,
  requestAnimationFrame: clock.requestAnimationFrame,
  cancelAnimationFrame: clock.cancelAnimationFrame,
});
performance.now = () => clock.now;
Date.now = () => epoch + clock.now;

const started = new Map<Animation, number>();

/** CSS animations and transitions run on the compositor's clock, so each is placed by hand. */
export function placeAnimations(): void {
  for (const animation of document.getAnimations()) {
    if (!started.has(animation)) {
      if (animation.playState !== "running") continue;
      started.set(animation, clock.now);
      animation.pause();
    }
    const elapsed = clock.now - started.get(animation)!;
    const end = animation.effect?.getComputedTiming().endTime;
    if (typeof end === "number" && elapsed >= end) animation.finish();
    else animation.currentTime = elapsed;
  }
}
