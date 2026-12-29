import { describe, expect, it } from "vitest";
import { DROPS, byDate, isUpcoming } from "@/lib/data/drops";
import { FACTS } from "@/lib/data/facts";
import { dayMonth, longDate } from "@/lib/format";

const isDate = (d: string) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

describe("drops", () => {
  it("have unique ids and brands we know", () => {
    expect(new Set(DROPS.map((d) => d.id)).size).toBe(DROPS.length);
    // Private photos are saved under these ids, so they can't be reused or renamed freely.
    expect(DROPS.filter((d) => !/^[a-z0-9-]+$/.test(d.id))).toEqual([]);
    expect(DROPS.filter((d) => !FACTS[d.brandId])).toEqual([]);
  });

  it.each(DROPS)("$id has a real date and a source", (d) => {
    expect(d.date).toMatch(/^\d{4}-\d{2}(-\d{2})?$/);
    expect(d.date).toSatisfy(isDate);
    expect(new URL(d.link).protocol).toBe("https:");
    expect(d.sourceName.trim()).not.toBe("");
    expect(d.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Date.parse(d.checkedAt)).toBeLessThanOrEqual(Date.now());
  });

  it("stay up on the day, and all month when only the month is known", () => {
    expect(isUpcoming("2027-01-09", "2027-01-09")).toBe(true);
    expect(isUpcoming("2027-01-09", "2027-01-10")).toBe(false);
    expect(isUpcoming("2027-02", "2027-02-28")).toBe(true);
    expect(isUpcoming("2027-02", "2027-03-01")).toBe(false);
  });

  it("put a month without a day after that month's dated drops", () => {
    const dates = ["2027-03-01", "2027-02", "2027-02-25"].map((date) => ({ date }));
    expect(dates.sort(byDate).map((d) => d.date)).toEqual(["2027-02-25", "2027-02", "2027-03-01"]);
  });

  it("show a month without inventing a day", () => {
    expect(longDate("2027-02")).toBe("February 2027");
    expect(dayMonth("2027-02")).toEqual({ day: "Feb", month: "2027" });
    expect(longDate("2027-01-09")).toBe("9 January 2027");
  });
});
