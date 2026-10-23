import { describe, expect, it } from "vitest";
import { iconTileClasses, iconTileRadiusPx, iconTileSizePx } from "./iconTileLogic";

describe("iconTileSizePx", () => {
  it("maps named sizes and defaults to md (48)", () => {
    expect(iconTileSizePx()).toBe(48);
    expect(iconTileSizePx("sm")).toBe(36);
    expect(iconTileSizePx("lg")).toBe(56);
  });
  it("uses numbers as-is, rounded and clamped to 16", () => {
    expect(iconTileSizePx(64.4)).toBe(64);
    expect(iconTileSizePx(4)).toBe(16);
  });
});

describe("iconTileRadiusPx", () => {
  it("scales with size but never below 8", () => {
    expect(iconTileRadiusPx(48)).toBe(13);
    expect(iconTileRadiusPx(20)).toBe(8);
  });
});

describe("iconTileClasses", () => {
  it("defaults to a solid primary tile", () => {
    expect(iconTileClasses()).toBe("kapiuara-icontile kapiuara-icontile--primary");
  });
  it("adds the soft modifier and custom class", () => {
    expect(iconTileClasses({ tone: "danger", soft: true, className: "x" })).toBe(
      "kapiuara-icontile kapiuara-icontile--danger kapiuara-icontile--soft x"
    );
  });
});
