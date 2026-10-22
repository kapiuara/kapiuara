import { describe, expect, it } from "vitest";
import { navBadgeA11yText, navBadgeView } from "./navBadgeLogic";

describe("navBadgeView", () => {
  it("sin valor, 0, negativo o NaN no dibuja nada", () => {
    expect(navBadgeView(undefined)).toBeNull();
    expect(navBadgeView(0)).toBeNull();
    expect(navBadgeView(-3)).toBeNull();
    expect(navBadgeView(Number.NaN)).toBeNull();
  });
  it("con `showZero` el 0 sí se muestra", () => {
    expect(navBadgeView(0, { showZero: true })).toEqual({ kind: "count", text: "0" });
  });
  it("número entero con tope", () => {
    expect(navBadgeView(3)).toEqual({ kind: "count", text: "3" });
    expect(navBadgeView(3.7)).toEqual({ kind: "count", text: "3" });
    expect(navBadgeView(99)).toEqual({ kind: "count", text: "99" });
    expect(navBadgeView(100)).toEqual({ kind: "count", text: "99+" });
    expect(navBadgeView(1200, { max: 999 })).toEqual({ kind: "count", text: "999+" });
  });
  it("`dot` es un aviso sin número", () => {
    expect(navBadgeView("dot")).toEqual({ kind: "dot" });
  });
});

describe("navBadgeA11yText", () => {
  it("usa `label` si está; si no, el número completo (sin tope)", () => {
    expect(navBadgeA11yText(3, "3 trámites vencidos")).toBe("3 trámites vencidos");
    expect(navBadgeA11yText(150)).toBe("150");
    expect(navBadgeA11yText(4, "  ")).toBe("4");
  });
  it("un dot sin label y un badge que no se dibuja no agregan texto", () => {
    expect(navBadgeA11yText("dot")).toBeNull();
    expect(navBadgeA11yText("dot", "Hay novedades")).toBe("Hay novedades");
    expect(navBadgeA11yText(0, "Nada")).toBeNull();
    expect(navBadgeA11yText(undefined)).toBeNull();
  });
});
