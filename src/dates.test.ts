import { describe, expect, it } from "vitest";
import { addDays, formatTimestamp, isOverdue, isValidDate, parseTimestamp, toDateString } from "./dates";

describe("isValidDate", () => {
  it("accepts a real date, including a leap day", () => {
    expect(isValidDate("2026-12-20")).toBe(true);
    expect(isValidDate("2028-02-29")).toBe(true);
  });

  it("rejects dates that do not exist or are badly written", () => {
    for (const value of ["2026-02-30", "2026-13-01", "2027-02-29", "12/20/2026", "soon", ""]) {
      expect(isValidDate(value), value).toBe(false);
    }
  });
});

describe("toDateString", () => {
  it("uses the local date, padded with zeros", () => {
    expect(toDateString(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
  });
});

describe("isOverdue", () => {
  it("is true only for dates before today", () => {
    expect(isOverdue("2026-12-13", "2026-12-14")).toBe(true);
    expect(isOverdue("2026-12-14", "2026-12-14")).toBe(false);
    expect(isOverdue("2027-01-01", "2026-12-14")).toBe(false);
  });
});

describe("addDays", () => {
  it("counts across month and year ends", () => {
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("timestamps", () => {
  it("reads database times as UTC", () => {
    expect(parseTimestamp("2026-12-14 18:30:00").toISOString()).toBe("2026-12-14T18:30:00.000Z");
  });

  it("shows the year and the time", () => {
    const shown = formatTimestamp("2026-03-10 12:34:00");
    expect(shown).toContain("2026");
    expect(shown).toContain(":34");
  });
});
