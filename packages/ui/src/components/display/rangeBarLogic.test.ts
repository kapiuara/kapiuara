import { describe, expect, it } from "vitest";
import { axisTicks, rangePercent, rangeSummary, segmentBox } from "./rangeBarLogic";

describe("rangePercent", () => {
  it("places a value on the track and clamps it to the ends", () => {
    expect(rangePercent(13, 6, 20)).toBe(50);
    expect(rangePercent(2, 6, 20)).toBe(0);
    expect(rangePercent(23, 6, 20)).toBe(100);
  });

  it("gives 0 for an empty track or a value that is not a number", () => {
    expect(rangePercent(5, 10, 10)).toBe(0);
    expect(rangePercent(Number.NaN, 0, 10)).toBe(0);
  });
});

describe("segmentBox", () => {
  it("is the start and the width of the range in percent", () => {
    const box = segmentBox({ from: 8, to: 15, variant: "soft" }, 6, 20);
    expect(box?.start).toBeCloseTo((2 / 14) * 100);
    expect(box?.width).toBeCloseTo(50);
  });

  it("runs a segment without an end to the end of the track", () => {
    const box = segmentBox({ from: 13, variant: "open" }, 6, 20);
    expect(box?.start).toBe(50);
    expect(box?.width).toBe(50);
  });

  it("keeps a short solid or open segment visible, but never a soft one", () => {
    expect(segmentBox({ from: 10, to: 10, variant: "solid" }, 0, 100)?.width).toBe(0.8);
    expect(segmentBox({ from: 10, to: 10, variant: "soft" }, 0, 100)?.width).toBe(0);
  });

  it("backs a minimum-width segment off the right edge instead of leaving the track", () => {
    expect(segmentBox({ from: 100, to: 100 }, 0, 100)).toEqual({ start: 99.2, width: 0.8 });
  });

  it("clips a segment to the track, swaps a reversed one and drops one fully outside", () => {
    expect(segmentBox({ from: 2, to: 13, variant: "soft" }, 6, 20)).toEqual({ start: 0, width: 50 });
    expect(segmentBox({ from: 13, to: 6, variant: "soft" }, 6, 20)).toEqual({ start: 0, width: 50 });
    expect(segmentBox({ from: 21, to: 22 }, 6, 20)).toBeNull();
    expect(segmentBox({ from: 1, to: 2 }, 6, 20)).toBeNull();
    expect(segmentBox({ from: 1, to: 2 }, 5, 5)).toBeNull();
  });
});

describe("axisTicks", () => {
  it("keeps the ticks on the track with their position", () => {
    expect(axisTicks([4, 6, 13, 20, 22], 6, 20)).toEqual([
      { value: 6, at: 0 },
      { value: 13, at: 50 },
      { value: 20, at: 100 }
    ]);
    expect(axisTicks([1], 3, 3)).toEqual([]);
  });
});

describe("rangeSummary", () => {
  it("reads the labelled segments, and an open one as running on", () => {
    const h = (v: number) => `${v} h`;
    expect(
      rangeSummary(
        [
          { from: 8, to: 15, label: "Horario" },
          { from: 8.5, to: 14, label: "Fichado" },
          { from: 15 },
          { from: 16, label: "Sin salida" }
        ],
        h
      )
    ).toBe("Horario 8 h–15 h; Fichado 8.5 h–14 h; Sin salida 16 h–…");
  });
});
