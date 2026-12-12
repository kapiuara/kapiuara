import { describe, expect, it } from "vitest";
import { cardClasses, hasCardHeader } from "./cardLogic";

describe("cardClasses", () => {
  it("default: card con padding", () => {
    expect(cardClasses()).toBe("kapi-card kapi-panelcard");
  });
  it("flush y className", () => {
    expect(cardClasses({ flush: true, className: "x" })).toBe(
      "kapi-card kapi-panelcard kapi-panelcard--flush x"
    );
  });
  it("selected marca la elegida", () => {
    expect(cardClasses({ selected: true })).toBe("kapi-card kapi-panelcard kapi-card--selected");
  });
  it("bordered dibuja el borde; tone lo tiñe con el color del tono", () => {
    expect(cardClasses({ bordered: true })).toBe("kapi-card kapi-panelcard kapi-card--bordered");
    expect(cardClasses({ tone: "danger" })).toBe(
      "kapi-card kapi-panelcard kapi-card--tone-danger kapi-card--mark-dot"
    );
  });
  it("toneMark: el punto por defecto; outline y stripe a pedido", () => {
    expect(cardClasses({ tone: "info", toneMark: "dot" })).toBe(
      "kapi-card kapi-panelcard kapi-card--tone-info kapi-card--mark-dot"
    );
    expect(cardClasses({ tone: "info", toneMark: "outline" })).toBe(
      "kapi-card kapi-panelcard kapi-card--tone-info kapi-card--mark-outline"
    );
    expect(cardClasses({ tone: "info", toneMark: "stripe" })).toBe(
      "kapi-card kapi-panelcard kapi-card--tone-info kapi-card--mark-stripe"
    );
  });
  it("toneMark sin tone no marca nada", () => {
    expect(cardClasses({ toneMark: "stripe" })).toBe("kapi-card kapi-panelcard");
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
    expect(cardClasses({ responsive: true })).toBe("kapi-card kapi-panelcard kapi-card--cq");
    expect(cardClasses({ flush: true, responsive: false })).toBe(
      "kapi-card kapi-panelcard kapi-panelcard--flush"
    );
  });
});

describe("cardClasses interactive", () => {
  it("agrega la clase del hover-lift sólo si se pide", () => {
    expect(cardClasses({ interactive: true })).toBe("kapi-card kapi-panelcard kapi-card--interactive");
    expect(cardClasses({ interactive: false })).toBe("kapi-card kapi-panelcard");
  });
  it("se combina con las demás y className queda al final", () => {
    expect(cardClasses({ flush: true, responsive: true, interactive: true, className: "x" })).toBe(
      "kapi-card kapi-panelcard kapi-panelcard--flush kapi-card--cq kapi-card--interactive x"
    );
  });
});
