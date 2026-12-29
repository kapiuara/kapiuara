import { describe, expect, it } from "vitest";
import { layoutSizeOf } from "./layoutSize";

const box = (rect: [number, number], offset: [number, number]): HTMLElement => {
  const el = document.createElement("div");
  el.getBoundingClientRect = () => new DOMRect(0, 0, rect[0], rect[1]);
  Object.defineProperty(el, "offsetWidth", { value: offset[0] });
  Object.defineProperty(el, "offsetHeight", { value: offset[1] });
  return el;
};

describe("layoutSizeOf", () => {
  it("ignores the scale of a running entrance animation", () => {
    expect(layoutSizeOf(box([384, 96], [400, 100]))).toEqual({ width: 400, height: 100 });
  });

  it("keeps the decimals of an unscaled box", () => {
    expect(layoutSizeOf(box([100.4, 33.6], [100, 34]))).toEqual({ width: 100.4, height: 33.6 });
  });

  it("falls back to the rect without offset size (SVG, jsdom)", () => {
    expect(layoutSizeOf(box([50, 20], [0, 0]))).toEqual({ width: 50, height: 20 });
  });
});
