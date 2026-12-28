export interface CachedStats<T> {
  stats: T;
  fetchedAt: number;
}

export interface StatsCacheOptions<T> {
  maxAge: number;
  read(): CachedStats<T> | undefined;
  write(entry: CachedStats<T>): void;
  load(): Promise<T>;
  waitUntil(refresh: Promise<unknown>): void;
  now?: () => number;
}

// A provider that fails during a refresh leaves its field undefined. Keep the earlier reading so
// one outage doesn't erase it; each reading carries its own updatedAt.
function merge<T extends object>(previous: T | undefined, next: T): T {
  if (!previous) return next;
  const merged = { ...previous };
  for (const key of Object.keys(next) as (keyof T)[]) {
    if (next[key] !== undefined) merged[key] = next[key];
  }
  return merged;
}

export function staleWhileRevalidate<T extends object>(options: StatsCacheOptions<T>) {
  const now = options.now ?? Date.now;
  let refreshing: Promise<T> | undefined;

  function refresh() {
    refreshing ??= options
      .load()
      .then((next) => {
        const stats = merge(options.read()?.stats, next);
        options.write({ stats, fetchedAt: now() });
        return stats;
      })
      .finally(() => {
        refreshing = undefined;
      });
    return refreshing;
  }

  return async (): Promise<{ stats: T; stale: boolean }> => {
    const cached = options.read();
    if (!cached) return { stats: await refresh(), stale: false };
    if (now() - cached.fetchedAt < options.maxAge) return { stats: cached.stats, stale: false };
    options.waitUntil(refresh().catch(() => undefined));
    return { stats: cached.stats, stale: true };
  };
}
