import { describe, expect, it } from "vite-plus/test";
import { ManualClock } from "./clock";

describe("ManualClock", () => {
  it("holds still until it is advanced, then runs due timers in time order", () => {
    const clock = new ManualClock();
    const ran: string[] = [];
    clock.setTimeout(() => ran.push(`late at ${clock.now}`), 30);
    clock.setTimeout(() => ran.push(`early at ${clock.now}`), 10);
    clock.setTimeout(() => ran.push("not yet"), 100);
    expect(ran).toEqual([]);
    clock.advanceTo(40);
    expect(ran).toEqual(["early at 10", "late at 30"]);
    expect(clock.now).toBe(40);
  });

  it("runs a timer that another timer sets within the same advance", () => {
    const clock = new ManualClock();
    const ran: number[] = [];
    clock.setTimeout(() => clock.setTimeout(() => ran.push(clock.now), 5), 5);
    clock.advanceTo(16);
    expect(ran).toEqual([10]);
  });

  it("repeats an interval until it is cleared", () => {
    const clock = new ManualClock();
    const ran: number[] = [];
    const id = clock.setInterval(() => ran.push(clock.now), 10);
    clock.advanceTo(35);
    clock.clearTimer(id);
    clock.advanceTo(100);
    expect(ran).toEqual([10, 20, 30]);
  });

  it("gives a loop one animation frame per advance and honours a cancel", () => {
    const clock = new ManualClock();
    const frames: number[] = [];
    clock.requestAnimationFrame(function loop(now) {
      frames.push(now);
      clock.requestAnimationFrame(loop);
    });
    clock.cancelAnimationFrame(clock.requestAnimationFrame(() => frames.push(-1)));
    clock.advanceTo(17);
    clock.advanceTo(33);
    expect(frames).toEqual([17, 33]);
  });
});
