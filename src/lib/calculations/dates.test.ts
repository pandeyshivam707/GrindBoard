import { describe, expect, it } from "vitest";
import {
  addDays,
  calendarDays,
  dateFromKey,
  daysBetween,
  isDateKey,
  localDateKey,
  relativeDueDate,
  startOfWeek,
} from "./dates";

describe("local calendar arithmetic", () => {
  it("uses the local calendar at midnight rather than a UTC date", () => {
    expect(localDateKey(new Date(2026, 9, 29, 0, 15))).toBe("2026-10-29");
    expect(localDateKey(new Date(2026, 9, 29, 23, 55))).toBe("2026-10-29");
  });
  it("round trips valid dates and rejects impossible days", () => {
    expect(localDateKey(dateFromKey("2028-02-29"))).toBe("2028-02-29");
    for (const invalid of [
      "2026-02-29",
      "2026-04-31",
      "2026-13-01",
      "nonsense",
      "2026-1-03",
    ])
      expect(isDateKey(invalid)).toBe(false);
  });
  it("crosses DST, leap days, months, and years by calendar day", () => {
    expect(addDays("2026-03-07", 2)).toBe("2026-03-09");
    expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("always starts a week on Monday, including across a year boundary", () => {
    expect(startOfWeek("2026-10-25")).toBe("2026-10-19");
    expect(startOfWeek("2026-10-26")).toBe("2026-10-26");
    expect(startOfWeek("2027-01-01")).toBe("2026-12-28");
  });
  it("builds exactly 33 complete Monday–Sunday weeks", () => {
    const days = calendarDays("2026-10-29");
    expect(days).toHaveLength(231);
    expect(new Set(days).size).toBe(231);
    expect(dateFromKey(days[0]).getDay()).toBe(1);
    expect(days.at(-1)).toBe("2026-11-01");
    expect(calendarDays("2026-10-29", 13)).toHaveLength(91);
  });
  it("labels overdue, today, and upcoming dates", () => {
    expect(relativeDueDate("2026-10-28", "2026-10-29")).toBe("1d overdue");
    expect(relativeDueDate("2026-10-29", "2026-10-29")).toBe("Today");
    expect(relativeDueDate("2026-10-30", "2026-10-29")).toBe("Tomorrow");
    expect(relativeDueDate("2026-11-01", "2026-10-29")).toBe("In 3 days");
  });
});
