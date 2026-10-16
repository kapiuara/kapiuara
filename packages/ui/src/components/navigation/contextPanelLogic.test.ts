import { describe, expect, it } from "vitest";
import { canCollapse, ctxPanelClasses, resolveCollapsed } from "./contextPanelLogic";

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
    expect(ctxPanelClasses({})).toBe("capy-ctxpanel");
    expect(ctxPanelClasses({ side: "left" })).toBe("capy-ctxpanel");
  });
  it("lado derecho agrega --right", () => {
    expect(ctxPanelClasses({ side: "right" })).toBe("capy-ctxpanel capy-ctxpanel--right");
  });
  it("plegado conserva la clase de lado (sin salto de order)", () => {
    expect(ctxPanelClasses({ side: "right", collapsed: true })).toBe(
      "capy-ctxpanel capy-ctxpanel--right is-collapsed"
    );
    expect(ctxPanelClasses({ side: "left", collapsed: true })).toBe("capy-ctxpanel is-collapsed");
  });
  it("agrega className al final", () => {
    expect(ctxPanelClasses({ side: "right", className: "x" })).toBe("capy-ctxpanel capy-ctxpanel--right x");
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
    expect(canCollapse({ onToggle: fn })).toBe(true);
    expect(canCollapse({ onCollapse: fn })).toBe(true);
  });
});
