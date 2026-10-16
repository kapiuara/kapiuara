import { describe, expect, it } from "vitest";
import {
  clampOffcanvasWidth,
  resolveInitialWidth,
  resolveMaxWidth,
  stepOffcanvasWidth,
  widthFromDrag
} from "./offcanvasResize";

describe("clampOffcanvasWidth", () => {
  it("clamps at both ends", () => {
    expect(clampOffcanvasWidth(100, 320, 900)).toBe(320);
    expect(clampOffcanvasWidth(1200, 320, 900)).toBe(900);
    expect(clampOffcanvasWidth(500, 320, 900)).toBe(500);
  });
});

describe("widthFromDrag", () => {
  it("right: dragging left grows, right shrinks", () => {
    expect(widthFromDrag("right", 500, 800, 700, 320, 900)).toBe(600);
    expect(widthFromDrag("right", 500, 800, 850, 320, 900)).toBe(450);
  });
  it("left: dragging right grows, left shrinks", () => {
    expect(widthFromDrag("left", 500, 500, 600, 320, 900)).toBe(600);
    expect(widthFromDrag("left", 500, 500, 450, 320, 900)).toBe(450);
  });
  it("clamps to min and max", () => {
    expect(widthFromDrag("right", 500, 800, 0, 320, 900)).toBe(900);
    expect(widthFromDrag("right", 500, 800, 2000, 320, 900)).toBe(320);
    expect(widthFromDrag("left", 500, 0, 2000, 320, 900)).toBe(900);
    expect(widthFromDrag("left", 500, 2000, 0, 320, 900)).toBe(320);
  });
  it("ignores vertical sides", () => {
    expect(widthFromDrag("top", 500, 0, 100, 320, 900)).toBe(500);
  });
});

describe("stepOffcanvasWidth", () => {
  it("right: ArrowLeft grows, ArrowRight shrinks", () => {
    expect(stepOffcanvasWidth("right", 500, "ArrowLeft", 320, 900, 16)).toBe(516);
    expect(stepOffcanvasWidth("right", 500, "ArrowRight", 320, 900, 16)).toBe(484);
  });
  it("left: ArrowRight grows, ArrowLeft shrinks", () => {
    expect(stepOffcanvasWidth("left", 500, "ArrowRight", 320, 900, 16)).toBe(516);
    expect(stepOffcanvasWidth("left", 500, "ArrowLeft", 320, 900, 16)).toBe(484);
  });
  it("Up grows and Down shrinks on both sides", () => {
    expect(stepOffcanvasWidth("right", 500, "ArrowUp", 320, 900, 16)).toBe(516);
    expect(stepOffcanvasWidth("left", 500, "ArrowDown", 320, 900, 16)).toBe(484);
  });
  it("clamps and ignores other keys", () => {
    expect(stepOffcanvasWidth("right", 900, "ArrowLeft", 320, 900, 16)).toBe(900);
    expect(stepOffcanvasWidth("right", 320, "ArrowRight", 320, 900, 16)).toBe(320);
    expect(stepOffcanvasWidth("right", 500, "Enter", 320, 900, 16)).toBeNull();
    expect(stepOffcanvasWidth("top", 500, "ArrowLeft", 320, 900, 16)).toBeNull();
  });
});

describe("resolveInitialWidth", () => {
  it("resolves number, numeric string and undefined", () => {
    expect(resolveInitialWidth(640, 520)).toBe(640);
    expect(resolveInitialWidth("480", 520)).toBe(480);
    expect(resolveInitialWidth("480px", 520)).toBe(480);
    expect(resolveInitialWidth(undefined, 520)).toBe(520);
  });
  it("falls back for non-numeric strings", () => {
    expect(resolveInitialWidth("min(640px, 90vw)", 520)).toBe(520);
    expect(resolveInitialWidth("50%", 520)).toBe(520);
  });
});

describe("resolveMaxWidth", () => {
  it("prefers explicit, then 90% viewport, then fallback", () => {
    expect(resolveMaxWidth(700, 1000)).toBe(700);
    expect(resolveMaxWidth(undefined, 1000)).toBe(900);
    expect(resolveMaxWidth(undefined)).toBe(960);
  });
});
