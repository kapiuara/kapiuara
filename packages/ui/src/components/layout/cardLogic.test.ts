import { describe, expect, it } from "vitest";
import { cardClasses, hasCardHeader } from "./cardLogic";

describe("cardClasses", () => {
  it("default: card con padding", () => {
    expect(cardClasses()).toBe("capy-card capy-panelcard");
  });
  it("flush y className", () => {
    expect(cardClasses({ flush: true, className: "x" })).toBe(
      "capy-card capy-panelcard capy-panelcard--flush x"
    );
  });
});

describe("hasCardHeader", () => {
  it("true con título o acciones", () => {
    expect(hasCardHeader("T", undefined)).toBe(true);
    expect(hasCardHeader(undefined, "A")).toBe(true);
  });
  it("false sin ninguno (null, false, vacío)", () => {
    expect(hasCardHeader(undefined, undefined)).toBe(false);
    expect(hasCardHeader(null, false)).toBe(false);
    expect(hasCardHeader("", "")).toBe(false);
  });
});
