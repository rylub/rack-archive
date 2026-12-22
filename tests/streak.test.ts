import { describe, expect, it } from "vitest";
import { streaks } from "@/lib/streak";

// 2026-12-21 is a Monday.
describe("streaks", () => {
  it("counts a run ending today", () => {
    const s = streaks(["2026-12-19", "2026-12-20", "2026-12-21"], "2026-12-21");
    expect([s.current, s.longest, s.loggedToday]).toEqual([3, 3, true]);
  });
  it("keeps yesterday's streak alive before today is logged", () => {
    expect(streaks(["2026-12-19", "2026-12-20"], "2026-12-21").current).toBe(2);
  });
  it("breaks after a missed day", () => {
    expect(streaks(["2026-12-18"], "2026-12-21").current).toBe(0);
  });
  it("finds the longest run and ignores duplicate days", () => {
    const s = streaks(["2026-12-01", "2026-12-02", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-10"], "2026-12-21");
    expect(s.longest).toBe(4);
  });
  it("counts days since Monday", () => {
    expect(streaks(["2026-12-20", "2026-12-21"], "2026-12-21").thisWeek).toBe(1);
    expect(streaks(["2026-12-21", "2026-12-22", "2026-12-24"], "2026-12-24").thisWeek).toBe(3);
  });
  it("is all zeros with nothing logged", () => {
    expect(streaks([], "2026-12-21")).toEqual({ current: 0, longest: 0, loggedToday: false, thisWeek: 0 });
  });
});
