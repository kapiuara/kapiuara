import { expect, it } from "vitest";
import { canShowCounts, chosenOptions, cutLabelOf, withFilter } from "./resultsScreenLogic";
import { RESULTS } from "./results.fixtures";

it("withFilter sets and removes one key without touching the others or the original", () => {
  const value = { turno: "m" };
  expect(withFilter(value, "sede", "n")).toEqual({ turno: "m", sede: "n" });
  expect(withFilter(value, "turno", null)).toEqual({});
  expect(value).toEqual({ turno: "m" });
});

it("cutLabelOf names the chosen values in the order of the filters and ignores unknown ones", () => {
  expect(cutLabelOf(RESULTS.filters, { turno: "m", sede: "n" })).toBe("Norte, Mañana");
  expect(cutLabelOf(RESULTS.filters, { sede: "x", otro: "n" })).toBeUndefined();
  expect(chosenOptions(RESULTS.filters, { sede: "x" })).toEqual([]);
});

it("canShowCounts hides the counts under the minimum, not the ones at it", () => {
  expect(canShowCounts({ answers: 4, notApplicable: 9 }, 5)).toBe(false);
  expect(canShowCounts({ answers: 5, notApplicable: 0 }, 5)).toBe(true);
  expect(canShowCounts(null, 5)).toBe(false);
  expect(canShowCounts("hidden", 5)).toBe(false);
});
