import { describe, expect, it } from "vitest";
import {
  canCollapse,
  clampCtxPanelWidth,
  ctxPanelClasses,
  ctxPanelWidthFromDrag,
  resolveCollapsed,
  stepCtxPanelWidth
} from "./contextPanelLogic";

describe("resolveCollapsed", () => {
  it("usa el valor interno cuando no es controlado", () => {
    expect(resolveCollapsed(undefined, false)).toBe(false);
    expect(resolveCollapsed(undefined, true)).toBe(true);
  });
  it("el controlado gana sobre el interno", () => {
    expect(resolveCollapsed(true, false)).toBe(true);
    expect(resolveCollapsed(false, true)).toBe(false);
  });
});

describe("ctxPanelClasses", () => {
  it("lado izquierdo expandido por defecto", () => {
    expect(ctxPanelClasses({})).toBe("kapiuara-ctxpanel");
    expect(ctxPanelClasses({ side: "left" })).toBe("kapiuara-ctxpanel");
  });
  it("lado derecho agrega --right", () => {
    expect(ctxPanelClasses({ side: "right" })).toBe("kapiuara-ctxpanel kapiuara-ctxpanel--right");
  });
  it("plegado conserva la clase de lado (sin salto de order)", () => {
    expect(ctxPanelClasses({ side: "right", collapsed: true })).toBe(
      "kapiuara-ctxpanel kapiuara-ctxpanel--right is-collapsed"
    );
    expect(ctxPanelClasses({ side: "left", collapsed: true })).toBe("kapiuara-ctxpanel is-collapsed");
  });
  it("agrega className al final", () => {
    expect(ctxPanelClasses({ side: "right", className: "x" })).toBe(
      "kapiuara-ctxpanel kapiuara-ctxpanel--right x"
    );
  });
});

describe("canCollapse", () => {
  const fn = () => {};
  it("sin ninguna prop no hay botón", () => {
    expect(canCollapse({})).toBe(false);
  });
  it("cualquier prop de plegado lo habilita", () => {
    expect(canCollapse({ collapsed: false })).toBe(true);
    expect(canCollapse({ collapsed: true })).toBe(true);
    expect(canCollapse({ defaultCollapsed: false })).toBe(true);
    expect(canCollapse({ defaultCollapsed: true })).toBe(true);
    expect(canCollapse({ onCollapsedChange: fn })).toBe(true);
  });
});

describe("resizing", () => {
  it("clampea a [min, max]", () => {
    expect(clampCtxPanelWidth(100, 200, 420)).toBe(200);
    expect(clampCtxPanelWidth(900, 200, 420)).toBe(420);
    expect(clampCtxPanelWidth(300, 200, 420)).toBe(300);
  });
  it("left agranda arrastrando a la derecha; right a la izquierda", () => {
    expect(ctxPanelWidthFromDrag("left", 258, 100, 150, 200, 420)).toBe(308);
    expect(ctxPanelWidthFromDrag("right", 258, 100, 50, 200, 420)).toBe(308);
    expect(ctxPanelWidthFromDrag("left", 258, 100, 900, 200, 420)).toBe(420);
  });
  it("flechas según el lado, respetando límites", () => {
    expect(stepCtxPanelWidth("left", 258, "ArrowRight", 200, 420)).toBe(274);
    expect(stepCtxPanelWidth("left", 258, "ArrowLeft", 200, 420)).toBe(242);
    expect(stepCtxPanelWidth("right", 258, "ArrowLeft", 200, 420)).toBe(274);
    expect(stepCtxPanelWidth("left", 415, "ArrowRight", 200, 420)).toBe(420);
    expect(stepCtxPanelWidth("left", 258, "Enter", 200, 420)).toBeNull();
  });
  it("is-resizing en las clases", () => {
    expect(ctxPanelClasses({ resizing: true })).toBe("kapiuara-ctxpanel is-resizing");
  });
});
