type Callback = (...args: unknown[]) => void;

interface Timer {
  readonly id: number;
  readonly run: () => void;
  readonly every: number | null;
  at: number;
}

/** Time that moves only when told to, so a slow screenshot never drops a frame. */
export class ManualClock {
  now = 0;
  private nextId = 1;
  private readonly timers = new Map<number, Timer>();
  private frames = new Map<number, FrameRequestCallback>();

  readonly setTimeout = (callback: Callback, delay = 0, ...args: unknown[]) =>
    this.schedule(callback, delay, null, args);

  readonly setInterval = (callback: Callback, delay = 0, ...args: unknown[]) =>
    this.schedule(callback, delay, Math.max(1, delay), args);

  readonly clearTimer = (id: number | undefined) => {
    if (id !== undefined) this.timers.delete(id);
  };

  readonly requestAnimationFrame = (callback: FrameRequestCallback) => {
    const id = this.nextId++;
    this.frames.set(id, callback);
    return id;
  };

  readonly cancelAnimationFrame = (id: number) => {
    this.frames.delete(id);
  };

  /** Runs every timer due by `time`, in order, then one animation frame. */
  advanceTo(time: number): void {
    for (let due = this.nextDue(time); due !== undefined; due = this.nextDue(time)) {
      this.now = Math.max(this.now, due.at);
      if (due.every === null) this.timers.delete(due.id);
      else due.at += due.every;
      due.run();
    }
    this.now = time;
    const frames = this.frames;
    this.frames = new Map();
    for (const callback of frames.values()) callback(time);
  }

  private schedule(callback: Callback, delay: number, every: number | null, args: unknown[]) {
    const id = this.nextId++;
    const at = this.now + Math.max(1, delay || 0);
    this.timers.set(id, { id, at, every, run: () => callback(...args) });
    return id;
  }

  private nextDue(time: number): Timer | undefined {
    let next: Timer | undefined;
    for (const timer of this.timers.values()) {
      if (timer.at <= time && (next === undefined || timer.at < next.at)) next = timer;
    }
    return next;
  }
}
