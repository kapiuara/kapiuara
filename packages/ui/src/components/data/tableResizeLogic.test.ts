import { describe, expect, it } from "vitest";
import {
  draftStickyLefts,
  draftStickyRights,
  endResizeDrag,
  moveResizeDrag,
  needsDraftLeftPaint,
  startResizeDrag
} from "./tableResizeLogic";

describe("startResizeDrag", () => {
  it("starts from the measured width, clamped and rounded", () => {
    expect(startResizeDrag("name", 100, 140.6, 60)).toEqual({
      key: "name",
      startX: 100,
      startWidth: 140.6,
      min: 60,
      width: 141
    });
    expect(startResizeDrag("name", 0, 20, 60).width).toBe(60);
  });
});

describe("moveResizeDrag", () => {
  const drag = startResizeDrag("name", 100, 150, 60);

  it("returns the drag with the new draft width", () => {
    expect(moveResizeDrag(drag, 130)).toEqual({ ...drag, width: 180 });
  });

  it("returns null when the draft width does not change (nothing to paint)", () => {
    expect(moveResizeDrag(drag, 100)).toBeNull();
    /* bajo el mínimo: ya estaba clampeado en el mínimo → sin cambio */
    const atMin = moveResizeDrag(drag, 0)!;
    expect(atMin.width).toBe(60);
    expect(moveResizeDrag(atMin, -50)).toBeNull();
  });
});

describe("endResizeDrag", () => {
  const drag = startResizeDrag("name", 100, 150, 60);

  it("commits the final width into the widths map on release", () => {
    expect(endResizeDrag({ ...drag, width: 200 }, { other: 90 }, "commit")).toEqual({
      other: 90,
      name: 200
    });
  });

  it("commits nothing when the pointer was released without resizing", () => {
    expect(endResizeDrag(drag, {}, "commit")).toBeNull();
  });

  it("commits nothing on cancel (the widths stay as they were)", () => {
    expect(endResizeDrag({ ...drag, width: 200 }, {}, "cancel")).toBeNull();
  });
});

describe("draftStickyLefts", () => {
  const cols = [{ key: "a", sticky: true, width: 100 }, { key: "b", sticky: true, width: 120 }, { key: "c" }];

  it("recomputes sticky offsets with the in-progress width of the dragged column", () => {
    expect(draftStickyLefts(cols, {}, "a", 150, 46)).toEqual([46, 196, undefined]);
  });

  it("uses committed overrides for the other columns", () => {
    expect(draftStickyLefts(cols, { a: 80 }, "b", 200, 0)).toEqual([0, 80, undefined]);
  });
});

describe("draftStickyRights", () => {
  const cols = [
    { key: "a" },
    { key: "b", sticky: "right" as const, width: 120 },
    { key: "c", sticky: "right" as const, width: 90 }
  ];

  it("recomputes right offsets from the edge with the in-progress width of the dragged column", () => {
    expect(draftStickyRights(cols, {}, "c", 140, 56)).toEqual([undefined, 196, 56]);
  });

  it("dragging the inner right column does not move the outer one", () => {
    expect(draftStickyRights(cols, { c: 100 }, "b", 200, 0)).toEqual([undefined, 100, 0]);
  });
});

describe("needsDraftLeftPaint", () => {
  it("skips a column whose draft left matches what is already on screen", () => {
    expect(needsDraftLeftPaint(120, 120, undefined)).toBe(false);
    expect(needsDraftLeftPaint(160, 120, 160)).toBe(false);
  });

  it("paints when the draft left moves away from the committed left", () => {
    expect(needsDraftLeftPaint(160, 120, undefined)).toBe(true);
  });

  it("repaints back to the committed left after an earlier draft moved it", () => {
    // Se ensanchó la columna previa (left pintado 160) y se volvió al ancho original (120).
    expect(needsDraftLeftPaint(120, 120, 160)).toBe(true);
  });
});
