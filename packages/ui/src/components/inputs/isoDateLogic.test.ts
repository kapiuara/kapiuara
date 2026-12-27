import { describe, expect, it } from "vitest";
import { formatIsoDate, parseIsoDate } from "./isoDateLogic";

describe("parseIsoDate", () => {
  it.each([
    ["2026-07-31", new Date(2026, 6, 31)],
    ["2026-07-31T00:00:00.000Z", new Date(2026, 6, 31)],
    ["2026-07-31 23:59:59", new Date(2026, 6, 31)],
    ["2024-02-29", new Date(2024, 1, 29)]
  ])("reads the day that is written: %s", (text, date) => {
    expect(parseIsoDate(text)).toEqual(date);
  });

  it.each([null, undefined, "", "  ", "2026-02-30", "2026-13-01", "31/07/2026", "2026-07-311", "hola"])(
    "%j is not a date",
    (text) => {
      expect(parseIsoDate(text)).toBeNull();
    }
  );

  it("time and date with time", () => {
    expect(parseIsoDate("08:05:30", "time")).toEqual(new Date(2000, 0, 1, 8, 5));
    expect(parseIsoDate("25:00", "time")).toBeNull();
    expect(parseIsoDate("2026-07-31T08:05", "datetime")).toEqual(new Date(2026, 6, 31, 8, 5));
    expect(parseIsoDate("2026-07-31", "datetime")).toEqual(new Date(2026, 6, 31));
    expect(parseIsoDate("2026-07-31T08:05:00-03:00", "datetime")).toEqual(new Date("2026-07-31T11:05:00Z"));
  });

  it("goes and comes back, also with a year below 100", () => {
    for (const text of ["2026-07-31", "0045-03-01"]) expect(formatIsoDate(parseIsoDate(text))).toBe(text);
    expect(formatIsoDate(parseIsoDate("08:05", "time"), "time")).toBe("08:05");
    expect(formatIsoDate(null)).toBe("");
    expect(formatIsoDate(new Date(Number.NaN))).toBe("");
  });
});
