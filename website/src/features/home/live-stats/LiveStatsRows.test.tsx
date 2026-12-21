// @vitest-environment jsdom
import { SpecSheet } from "@heywood.dev/ui/layout/SpecSheet";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vite-plus/test";
import type { LiveStats } from "./functions";
import { LiveStatsRows } from "./LiveStatsRows";
import { useLiveStats } from "./use-live-stats";

const { refresh, setHomeBattery } = vi.hoisted(() => ({
  refresh: vi.fn(),
  setHomeBattery: vi.fn(),
}));
vi.mock("./functions", () => ({ getLiveStats: refresh }));
vi.mock("../../phone/home-runtime", () => ({ setHomeBattery }));

const updatedAt = "2026-12-12T01:30:00.000Z";
const publicRows: LiveStats = {
  readAt: updatedAt,
  song: {
    value: { track: "Go", artist: "The Chemical Brothers, Q-Tip", playing: false },
    updatedAt,
  },
  contributions: { value: 12345, updatedAt },
  place: undefined,
  weather: undefined,
  timeZone: undefined,
  battery: undefined,
};
const fullRows: LiveStats = {
  ...publicRows,
  place: { value: { city: "Atlanta", region: "GA", country: "US" }, updatedAt },
  timeZone: { value: "America/New_York", updatedAt },
  weather: { value: { code: 0, temperature: 43, high: 54, low: 39 }, updatedAt },
  battery: { value: { level: 82, charging: true }, updatedAt },
};

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function Rows({ initial = publicRows }: { initial?: LiveStats | null }) {
  const { stats, stale } = useLiveStats(initial);
  return (
    <SpecSheet label="Specifications">
      {stats && <LiveStatsRows stats={stats} stale={stale} />}
    </SpecSheet>
  );
}

it("requests readings on hydration when the page was rendered without them", async () => {
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  refresh.mockResolvedValue(fullRows);
  const view = <Rows initial={null} />;
  const container = document.createElement("div");
  container.innerHTML = renderToString(view);
  expect(container.textContent).not.toContain("Atlanta");
  expect(refresh).not.toHaveBeenCalled();
  document.body.append(container);
  render(view, { container, hydrate: true });
  expect(await screen.findByText("Atlanta, GA")).toBeDefined();
  expect(refresh).toHaveBeenCalledOnce();
});

it("shows supplied public data and refreshes push rows without a reload only while visible", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(updatedAt));
  let hidden = false;
  vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
  refresh.mockResolvedValue(fullRows);
  render(<Rows />);
  expect(screen.getByText("Last song")).toBeDefined();
  expect(screen.getByText("Go · The Chemical Brothers, Q-Tip")).toBeDefined();
  expect(screen.getByText("12,345")).toBeDefined();
  for (const label of ["Location", "Local time", "Battery"]) {
    expect(screen.queryByText(label)).toBeNull();
  }

  hidden = true;
  fireEvent(document, new Event("visibilitychange"));
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  expect(refresh).not.toHaveBeenCalled();
  hidden = false;
  await act(async () => {
    fireEvent(document, new Event("visibilitychange"));
  });
  expect(screen.getByText("Atlanta, GA")).toBeDefined();
  expect(screen.getByText("82% · Charging")).toBeDefined();
  const clock = screen.getByText(/8:31:00 PM EST/);
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(clock.textContent).toBe("8:31:01 PM EST");
  refresh.mockRejectedValue(new Error("offline"));
  await act(() => vi.advanceTimersByTimeAsync(59_000));
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(screen.getByText("82% · Charging")).toBeDefined();
});

it("describes the weather icon and opens its tooltip on focus", () => {
  render(
    <SpecSheet>
      <LiveStatsRows stats={fullRows} />
    </SpecSheet>,
  );
  const trigger = screen.getByRole("button", { name: "Weather" });
  fireEvent.focus(trigger);
  const tooltip = screen.getByRole("tooltip");
  expect(trigger.getAttribute("aria-describedby")).toBe(tooltip.id);
  expect(tooltip.textContent).toBe("Clear, 43°F. High 54°, low 39°.");
  fireEvent.keyDown(trigger, { key: "Escape" });
  expect(screen.queryByRole("tooltip")).toBeNull();
});

it("server-renders the read time with a cached time zone and hydrates before ticking", async () => {
  vi.useFakeTimers();
  const readAt = "2026-12-12T01:39:10.000Z";
  const stats = { ...fullRows, readAt };
  const view = (
    <SpecSheet>
      <LiveStatsRows stats={stats} />
    </SpecSheet>
  );
  const container = document.createElement("div");
  container.innerHTML = renderToString(view);
  document.body.append(container);
  try {
    expect(container.querySelector("time")?.textContent).toBe("8:39:10 PM EST");
    expect(container.querySelector("time")?.dateTime).toBe(readAt);

    vi.setSystemTime(new Date("2026-12-12T01:39:13.000Z"));
    const onRecoverableError = vi.fn();
    render(view, { container, hydrate: true, onRecoverableError });
    expect(onRecoverableError).not.toHaveBeenCalled();
    const clock = screen.getByText("8:39:13 PM EST");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(clock.textContent).toBe("8:39:14 PM EST");
  } finally {
    container.remove();
  }
});

it("refreshes an old prerendered snapshot on hydration without dating it when the refresh succeeds", async () => {
  vi.setSystemTime(new Date("2026-12-14T01:30:00.000Z"));
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  refresh.mockResolvedValue({
    ...fullRows,
    readAt: "2026-12-14T01:30:00.000Z",
    battery: { value: { level: 60, charging: false }, updatedAt },
  });
  const view = <Rows initial={fullRows} />;
  const container = document.createElement("div");
  container.innerHTML = renderToString(view);
  expect(container.textContent).toContain("82% · Charging");
  document.body.append(container);
  try {
    await act(async () => {
      render(view, { container, hydrate: true });
    });
    expect(refresh).toHaveBeenCalledOnce();
    expect(screen.getByText("60% · Not charging")).toBeDefined();
    expect(screen.queryByText("Last updated")).toBeNull();
  } finally {
    container.remove();
  }
});

it("keeps an old snapshot when the API is unreachable and says when it was read", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-14T01:30:00.000Z"));
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  refresh.mockRejectedValue(new Error("offline"));
  await act(async () => {
    render(<Rows initial={fullRows} />);
  });
  expect(refresh).toHaveBeenCalledOnce();
  expect(screen.getByText("82% · Charging")).toBeDefined();
  expect(screen.getByText("Last updated")).toBeDefined();

  refresh.mockResolvedValue({ ...fullRows, readAt: new Date().toISOString() });
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  expect(screen.queryByText("Last updated")).toBeNull();
});

it("sets the homepage phone's battery bars from the server's reading and each refresh, never without one", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(updatedAt));
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  function Phone({ initial }: { initial: LiveStats }) {
    useLiveStats(initial);
    return null;
  }
  render(<Phone initial={publicRows} />);
  expect(setHomeBattery).not.toHaveBeenCalled();
  cleanup();

  const at = (level: number): LiveStats => ({
    ...publicRows,
    battery: { value: { level, charging: false }, updatedAt },
  });
  render(<Phone initial={at(30)} />);
  expect(setHomeBattery.mock.calls).toEqual([[2]]);
  refresh.mockResolvedValue(at(82));
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  expect(setHomeBattery.mock.calls).toEqual([[2], [4]]);
  // A refresh without a battery reading keeps the last one.
  refresh.mockResolvedValue(publicRows);
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  expect(setHomeBattery.mock.calls).toEqual([[2], [4]]);
});
