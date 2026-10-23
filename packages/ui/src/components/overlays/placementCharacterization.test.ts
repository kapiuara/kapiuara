// Tests de caracterización: fijan la salida de los helpers de posicionamiento históricos
// (antes de cada componente) para probar que, como wrappers del motor `placePopover`,
// devuelven exactamente lo mismo, incluidos los bordes (flip, desborde, sin medir, punto, null).
import { describe, expect, it } from "vitest";
import { clampMenuPosition } from "../../hooks/rightClick";
import { popoverPosition } from "../feedback/tourLogic";
import { menuPositionFrom } from "../inputs/autocompleteLogic";
import { placeMenu } from "../inputs/selectLogic";
import { resolveTooltipSide } from "./KapiuaraTooltip";
import { ACTION_MENU_PLACEMENT, clampMenuLeft, placeActionMenu } from "./menuButtonLogic";
import { placePopover } from "./popoverLogic";

describe("placeMenu (KapiuaraSelect)", () => {
  const rect = { top: 100, bottom: 130, left: 50, width: 200 };
  it("abajo con gap 6 y ancho del control", () => {
    expect(placeMenu(rect, 150, 800)).toEqual({ top: 136, left: 50, width: 200, placement: "bottom" });
  });
  it("no entra abajo y arriba hay más lugar: arriba", () => {
    expect(placeMenu({ ...rect, top: 700, bottom: 730 }, 150, 800)).toEqual({
      top: 544,
      left: 50,
      width: 200,
      placement: "top"
    });
  });
  it("no entra abajo y arriba hay menos lugar: se queda abajo", () => {
    expect(placeMenu({ ...rect, top: 60, bottom: 90 }, 760, 800)).toMatchObject({
      top: 96,
      placement: "bottom"
    });
  });
  it("desborda los dos lados: arriba con top acotado a 0", () => {
    expect(placeMenu({ ...rect, top: 500, bottom: 530 }, 900, 800)).toMatchObject({
      top: 0,
      placement: "top"
    });
  });
  it("sin medir (alto 0) no da vuelta", () => {
    expect(placeMenu({ ...rect, top: 790, bottom: 800 }, 0, 800)).toMatchObject({
      top: 806,
      placement: "bottom"
    });
  });
  it("ancho inválido → 0; gap configurable; sin acotar en horizontal", () => {
    expect(placeMenu({ ...rect, width: -5 }, 10, 800).width).toBe(0);
    expect(placeMenu({ ...rect, width: Number.POSITIVE_INFINITY }, 10, 800).width).toBe(0);
    expect(placeMenu(rect, 10, 800, 0).top).toBe(130);
    expect(placeMenu({ ...rect, left: -40 }, 10, 800).left).toBe(-40);
  });
});

describe("menuPositionFrom (KapiuaraAutocomplete)", () => {
  it("siempre abajo, sin flip ni acotar", () => {
    expect(menuPositionFrom({ left: 10, bottom: 50, width: 120 }, 4)).toEqual({
      top: 54,
      left: 10,
      width: 120
    });
    expect(menuPositionFrom({ left: 10, bottom: 5000, width: 120 })).toEqual({
      top: 5000,
      left: 10,
      width: 120
    });
    expect(menuPositionFrom({ left: 0, bottom: 0, width: Number.POSITIVE_INFINITY }).width).toBe(0);
  });
});

describe("placeActionMenu (KapiuaraMenuButton)", () => {
  const vp = { width: 1000, height: 800 };
  const menu = { width: 160, height: 120 };
  const rect = { top: 100, bottom: 130, left: 100, right: 200 };
  it("mitad izquierda: abajo, alineado a la izquierda", () => {
    expect(placeActionMenu(rect, menu, vp)).toEqual({
      top: 136,
      left: 100,
      placement: "bottom",
      align: "left"
    });
  });
  it("mitad derecha: alineado al borde derecho del disparador", () => {
    expect(placeActionMenu({ ...rect, left: 700, right: 800 }, menu, vp)).toMatchObject({
      left: 640,
      align: "right"
    });
  });
  it("mitad derecha pero a la derecha desborda por izquierda: queda a la izquierda", () => {
    expect(
      placeActionMenu({ ...rect, left: 520, right: 540 }, { width: 600, height: 120 }, vp)
    ).toMatchObject({ left: 520, align: "left" });
  });
  it("desborda por ambos lados: izquierda", () => {
    expect(
      placeActionMenu(
        { ...rect, left: 100, right: 120 },
        { width: 450, height: 50 },
        { width: 500, height: 800 }
      )
    ).toMatchObject({ left: 100, align: "left" });
  });
  it("prefer up: arriba si entra", () => {
    expect(placeActionMenu({ ...rect, top: 400, bottom: 430 }, menu, vp, 6, "up")).toMatchObject({
      top: 274,
      placement: "top"
    });
  });
  it("prefer up: baja si no entra arriba y abajo hay más lugar", () => {
    expect(placeActionMenu({ ...rect, top: 50, bottom: 80 }, menu, vp, 6, "up")).toMatchObject({
      top: 86,
      placement: "bottom"
    });
  });
  it("prefer up: no entra en ninguno pero arriba hay más o igual: arriba con top 0", () => {
    expect(
      placeActionMenu({ ...rect, top: 500, bottom: 530 }, { width: 160, height: 900 }, vp, 6, "up")
    ).toMatchObject({ top: 0, placement: "top" });
    expect(
      placeActionMenu({ ...rect, top: 400, bottom: 400 }, { width: 160, height: 900 }, vp, 6, "up")
    ).toMatchObject({ top: 0, placement: "top" });
  });
  it("prefer down: da vuelta arriba cerca del borde inferior", () => {
    expect(placeActionMenu({ ...rect, top: 700, bottom: 730 }, menu, vp)).toMatchObject({
      top: 574,
      placement: "top"
    });
  });
  it("sin medir (0x0): abajo; la mitad decide la alineación", () => {
    expect(
      placeActionMenu({ top: 790, bottom: 800, left: 900, right: 950 }, { width: 0, height: 0 }, vp)
    ).toEqual({ top: 806, left: 950, placement: "bottom", align: "right" });
  });
  it("gap y margin configurables", () => {
    expect(placeActionMenu(rect, menu, vp, 0).top).toBe(130);
    expect(
      placeActionMenu({ ...rect, left: 0, right: 160 }, menu, { width: 1000, height: 800 }, 6, "down", 0)
    ).toMatchObject({ align: "left", left: 0 });
  });
});

describe("clampMenuLeft (KapiuaraMenuButton)", () => {
  it("acota al viewport con margen", () => {
    expect(clampMenuLeft(100, 160, 1000)).toBe(100);
    expect(clampMenuLeft(950, 160, 1000)).toBe(832);
    expect(clampMenuLeft(-20, 160, 1000)).toBe(8);
    expect(clampMenuLeft(0, 1200, 1000)).toBe(8);
    expect(clampMenuLeft(999, 10, 1000, 0)).toBe(990);
  });
});

describe("clampMenuPosition (KapiuaraContextMenu, ancla punto)", () => {
  const vp = { width: 1000, height: 800 };
  it("acota ambos ejes y nunca da vuelta", () => {
    expect(clampMenuPosition(100, 100, { width: 200, height: 300 }, vp)).toEqual({ left: 100, top: 100 });
    expect(clampMenuPosition(950, 700, { width: 200, height: 300 }, vp)).toEqual({ left: 792, top: 492 });
    expect(clampMenuPosition(-5, -5, { width: 200, height: 300 }, vp)).toEqual({ left: 8, top: 8 });
    expect(clampMenuPosition(500, 500, { width: 1200, height: 900 }, vp)).toEqual({ left: 8, top: 8 });
    expect(clampMenuPosition(999, 799, { width: 10, height: 10 }, vp, 0)).toEqual({ left: 990, top: 790 });
  });
});

describe("popoverPosition (KapiuaraTour)", () => {
  const vp = { width: 1000, height: 800 };
  const rect = (r: { top: number; bottom: number; left: number }) => ({
    ...r,
    right: r.left + 100,
    width: 100,
    height: r.bottom - r.top
  });
  it("abajo con gap 12 y ancho 300", () => {
    expect(popoverPosition(rect({ top: 100, bottom: 130, left: 200 }), vp)).toEqual({
      top: 142,
      left: 200,
      width: 300
    });
  });
  it("no entra abajo: arriba aunque arriba haya menos lugar, con piso 12", () => {
    expect(popoverPosition(rect({ top: 700, bottom: 730, left: 200 }), vp).top).toBe(508);
    expect(popoverPosition(rect({ top: 100, bottom: 700, left: 200 }), vp).top).toBe(12);
  });
  it("horizontal acotado con 12", () => {
    expect(popoverPosition(rect({ top: 0, bottom: 10, left: 900 }), vp).left).toBe(688);
    expect(popoverPosition(rect({ top: 0, bottom: 10, left: -50 }), vp).left).toBe(12);
  });
  it("sin ancla: arriba a la izquierda (24), acotado en viewports angostos", () => {
    expect(popoverPosition(null, vp)).toEqual({ top: 24, left: 24, width: 300 });
    expect(popoverPosition(null, { width: 200, height: 800 })).toEqual({ top: 24, left: 12, width: 176 });
    expect(popoverPosition(null, { width: 10, height: 800 })).toEqual({ top: 24, left: 12, width: 0 });
  });
  it("tamaño propio; tamaño 0 igual da vuelta si el gap no entra", () => {
    expect(popoverPosition(rect({ top: 700, bottom: 730, left: 0 }), vp, { width: 200, height: 50 })).toEqual(
      {
        top: 742,
        left: 12,
        width: 200
      }
    );
    expect(popoverPosition(rect({ top: 780, bottom: 790, left: 0 }), vp, { width: 0, height: 0 }).top).toBe(
      768
    );
  });
});

describe("resolveTooltipSide (KapiuaraTooltip) — lo que no cambia", () => {
  it("right y top conservan su resolución", () => {
    expect(resolveTooltipSide("right", { top: 100, right: 100 }, "Hola", 1200)).toBe("right");
    expect(resolveTooltipSide("right", { top: 100, right: 1150 }, "Hola", 1200)).toBe("left");
    expect(resolveTooltipSide("top", { top: 44, right: 0 }, "Hola", 1200)).toBe("top");
    expect(resolveTooltipSide("top", { top: 43, right: 0 }, "Hola", 1200)).toBe("bottom");
  });
});

describe("KapiuaraMenuButton: opciones del motor = placeActionMenu + clampMenuLeft", () => {
  const vp = { width: 1000, height: 800 };
  const cases = [
    { rect: { top: 100, bottom: 130, left: 100, right: 200 }, menu: { width: 160, height: 120 } },
    { rect: { top: 700, bottom: 730, left: 900, right: 990 }, menu: { width: 160, height: 120 } },
    { rect: { top: 400, bottom: 430, left: 520, right: 540 }, menu: { width: 600, height: 300 } },
    { rect: { top: 10, bottom: 40, left: -30, right: 10 }, menu: { width: 1200, height: 50 } }
  ];
  it.each(cases)("mismo resultado (%#)", ({ rect, menu }) => {
    for (const prefer of ["down", "up"] as const) {
      const old = placeActionMenu(rect, menu, vp, 6, prefer);
      const p = placePopover(
        { ...rect, width: rect.right - rect.left, height: rect.bottom - rect.top },
        menu,
        vp,
        {
          ...ACTION_MENU_PLACEMENT,
          side: prefer === "up" ? "top" : "bottom",
          offset: 6
        }
      );
      expect(p.top).toBe(old.top);
      expect(p.left).toBe(clampMenuLeft(old.left, menu.width, vp.width));
      expect(p.side).toBe(old.placement);
      expect(p.align === "end" ? "right" : "left").toBe(old.align);
    }
  });
});
