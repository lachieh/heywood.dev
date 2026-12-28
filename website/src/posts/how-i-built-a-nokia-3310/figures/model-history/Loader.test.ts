import { describe, expect, it } from "vite-plus/test";
import { bounce, ends } from "./Loader";

const steps = Array.from({ length: 241 }, (_, index) => index / 240);

describe("the loader's line", () => {
  it("starts as a point and ends as one, a lap on, so the period repeats without a jump", () => {
    expect(ends(0)).toEqual({ tail: 0, head: 0 });
    expect(ends(1)).toEqual({ tail: 1, head: 1 });
    expect(bounce(0)).toBe(0);
    expect(bounce(1)).toBeCloseTo(0, 10);
  });

  it("grows while the head outruns the tail, and never turns inside out", () => {
    let longest = 0;
    let previous = ends(0);
    for (const x of steps.slice(1)) {
      const now = ends(x);
      expect(now.head).toBeGreaterThanOrEqual(now.tail);
      if (x <= 0.6) {
        expect(now.head - previous.head).toBeGreaterThanOrEqual(now.tail - previous.tail);
        longest = Math.max(longest, now.head - now.tail);
      }
      previous = now;
    }
    expect(longest).toBeGreaterThan(0.5);
  });

  it("keeps the dot between the two ends", () => {
    for (const x of steps) expect(bounce(x)).toBeGreaterThanOrEqual(0);
    for (const x of steps) expect(bounce(x)).toBeLessThanOrEqual(1);
  });
});
