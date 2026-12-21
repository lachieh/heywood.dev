import { afterEach, expect, it, vi } from "vite-plus/test";
import { getLiveStats, initialLiveStats } from "./functions";

vi.mock("./read.server", () => ({ readLiveStats: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("prerenders the API's readings into a Pages build and builds without them when it is down", async () => {
  vi.stubEnv("VITE_API_ORIGIN", "https://api.heywood.dev");
  vi.stubEnv("SSR", true);
  const readAt = "2026-12-12T01:30:00.000Z";
  const song = { value: { track: "Go", artist: "Q-Tip", playing: false }, updatedAt: readAt };
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ readAt, song })),
  );
  expect(await initialLiveStats()).toEqual({ readAt, song });

  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("fetch failed");
    }),
  );
  expect(await initialLiveStats()).toBeNull();
});

it("defers Pages readings in the browser to the API and skips unusable rows", async () => {
  vi.stubEnv("VITE_API_ORIGIN", "https://api.heywood.dev");
  vi.stubEnv("SSR", false);
  const readAt = "2026-12-12T01:30:00.000Z";
  const battery = { value: { level: 82, charging: true }, updatedAt: readAt };
  const song = {
    value: { track: "Go", artist: "Chemical Brothers", playing: true },
    updatedAt: readAt,
  };
  const request = vi.fn<typeof fetch>().mockResolvedValueOnce(
    Response.json({
      readAt,
      battery,
      song,
      timeZone: { value: "invalid-zone", updatedAt: readAt },
      place: { value: { latitude: 30, longitude: 90 }, updatedAt: readAt },
    }),
  );
  vi.stubGlobal("fetch", request);
  expect(await initialLiveStats()).toBeNull();
  expect(request).not.toHaveBeenCalled();
  expect(await getLiveStats()).toEqual({ readAt, battery, song });
  expect(request.mock.calls[0]?.[0]).toBe("https://api.heywood.dev/api/stats");
});

it("rejects a failed API read so the previous data stays visible", async () => {
  vi.stubEnv("VITE_API_ORIGIN", "https://api.heywood.dev");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 503 })),
  );
  await expect(getLiveStats()).rejects.toThrow("503");
});
