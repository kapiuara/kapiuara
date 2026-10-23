import { describe, expect, it } from "vitest";
import { cardClasses, hasCardHeader } from "./cardLogic";

describe("cardClasses", () => {
  it("default: card con padding", () => {
    expect(cardClasses()).toBe("kapiuara-card kapiuara-panelcard");
  });
  it("flush y className", () => {
    expect(cardClasses({ flush: true, className: "x" })).toBe(
      "kapiuara-card kapiuara-panelcard kapiuara-panelcard--flush x"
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

describe("cardClasses responsive", () => {
  it("agrega la clase de contenedor sólo si se pide", () => {
    expect(cardClasses({ responsive: true })).toBe("kapiuara-card kapiuara-panelcard kapiuara-card--cq");
    expect(cardClasses({ flush: true, responsive: false })).toBe(
      "kapiuara-card kapiuara-panelcard kapiuara-panelcard--flush"
    );
  });
});
