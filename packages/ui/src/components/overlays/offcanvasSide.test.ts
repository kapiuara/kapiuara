import { describe, expect, it } from "vitest";
import {
  DEFAULT_OFFCANVAS_HEIGHT,
  isHorizontalSide,
  normalizeSide,
  pushForSide,
  sideDataAttr,
  sizeVar
} from "./offcanvasSide";

describe("normalizeSide", () => {
  it("keeps valid sides and falls back to right", () => {
    expect(normalizeSide("left")).toBe("left");
    expect(normalizeSide("top")).toBe("top");
    expect(normalizeSide("bottom")).toBe("bottom");
    expect(normalizeSide(undefined)).toBe("right");
    expect(normalizeSide("diagonal")).toBe("right");
  });
});

describe("isHorizontalSide", () => {
  it("is true only for left/right", () => {
    expect(isHorizontalSide("left")).toBe(true);
    expect(isHorizontalSide("right")).toBe(true);
    expect(isHorizontalSide("top")).toBe(false);
    expect(isHorizontalSide("bottom")).toBe(false);
  });
});

describe("sideDataAttr", () => {
  it("omits the attribute for the default edge", () => {
    expect(sideDataAttr("right")).toBeUndefined();
    expect(sideDataAttr("left")).toBe("left");
    expect(sideDataAttr("bottom")).toBe("bottom");
  });
});

describe("sizeVar", () => {
  it("uses width for left/right and ignores height", () => {
    expect(sizeVar("right", 400, "30vh", "520px")).toEqual({ name: "--kapiuara-offc-width", value: "400px" });
    expect(sizeVar("left", undefined, undefined, "520px")).toEqual({
      name: "--kapiuara-offc-width",
      value: "520px"
    });
  });
  it("uses height for top/bottom and ignores width", () => {
    expect(sizeVar("top", 999, "40vh", "520px")).toEqual({ name: "--kapiuara-offc-height", value: "40vh" });
    expect(sizeVar("bottom", 999, 300, "520px")).toEqual({ name: "--kapiuara-offc-height", value: "300px" });
    expect(sizeVar("bottom", 999, undefined, "520px").value).toBe(DEFAULT_OFFCANVAS_HEIGHT);
  });
});

describe("pushForSide", () => {
  const push = { scale: 0.96, translateX: -16 };
  it("leaves right untouched", () => {
    expect(pushForSide("right", push)).toBe(push);
  });
  it("mirrors the X shift for left", () => {
    expect(pushForSide("left", push)).toEqual({ scale: 0.96, translateX: 16 });
    expect(Object.is(pushForSide("left", { scale: 1, translateX: 0 }).translateX, 0)).toBe(true);
  });
  it("does not push top/bottom", () => {
    expect(pushForSide("top", push)).toEqual({ scale: 1, translateX: 0 });
    expect(pushForSide("bottom", push)).toEqual({ scale: 1, translateX: 0 });
  });
});
