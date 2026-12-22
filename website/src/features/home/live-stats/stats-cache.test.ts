import { expect, it } from "vite-plus/test";
import { type CachedStats, staleWhileRevalidate } from "./stats-cache.server";

interface Stats {
  battery?: number;
  song?: string;
}

const minute = 60_000;

function setup(results: Stats[]) {
  let clock = 0;
  let disk: CachedStats<Stats> | undefined;
  const loads: number[] = [];
  const background: Promise<unknown>[] = [];
  const read = staleWhileRevalidate<Stats>({
    maxAge: 5 * minute,
    read: () => disk,
    write: (entry) => {
      disk = entry;
    },
    load: async () => {
      loads.push(clock);
      const next = results.shift();
      if (!next) throw new Error("Provider down");
      return next;
    },
    waitUntil: (refresh) => background.push(refresh),
    now: () => clock,
  });
  return {
    read,
    loads,
    at(minutes: number) {
      clock = minutes * minute;
    },
    settle: () => Promise.all(background.splice(0)),
  };
}

it("serves fresh results for five minutes, then stale ones while it refreshes", async () => {
  const cache = setup([
    { battery: 80, song: "Go" },
    { battery: 70, song: "Stop" },
  ]);

  cache.at(0);
  expect(await cache.read()).toEqual({ stats: { battery: 80, song: "Go" }, stale: false });

  cache.at(3);
  expect(await cache.read()).toEqual({ stats: { battery: 80, song: "Go" }, stale: false });
  expect(cache.loads).toEqual([0]);

  cache.at(8);
  expect(await cache.read()).toEqual({ stats: { battery: 80, song: "Go" }, stale: true });
  await cache.settle();
  expect(cache.loads).toEqual([0, 8 * minute]);

  cache.at(9);
  expect(await cache.read()).toEqual({ stats: { battery: 70, song: "Stop" }, stale: false });
  expect(cache.loads).toHaveLength(2);
});

it("starts one refresh for concurrent stale reads", async () => {
  const cache = setup([{ song: "Go" }, { song: "Stop" }]);
  await cache.read();
  cache.at(6);
  await Promise.all([cache.read(), cache.read(), cache.read()]);
  await cache.settle();
  expect(cache.loads).toHaveLength(2);
});

it("keeps a cached reading that a refresh could not get", async () => {
  const cache = setup([{ battery: 80, song: "Go" }, { battery: 70 }]);
  await cache.read();
  cache.at(6);
  await cache.read();
  await cache.settle();
  expect((await cache.read()).stats).toEqual({ battery: 70, song: "Go" });
});

it("keeps serving the stale entry when a refresh fails, and retries on the next read", async () => {
  const cache = setup([{ song: "Go" }]);
  await cache.read();
  cache.at(6);
  expect(await cache.read()).toEqual({ stats: { song: "Go" }, stale: true });
  await cache.settle();
  cache.at(7);
  expect(await cache.read()).toEqual({ stats: { song: "Go" }, stale: true });
  await cache.settle();
  expect(cache.loads).toEqual([0, 6 * minute, 7 * minute]);
});
