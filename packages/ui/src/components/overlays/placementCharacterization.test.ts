// Tests de caracterización: fijan la salida del motor `placePopover` con las opciones que declara
// cada componente (`SELECT_MENU_PLACEMENT`, `ACTION_MENU_PLACEMENT`, `TOUR_PLACEMENT`…), incluidos
// los bordes (flip, desborde, sin medir, punto, null). Antes pasaban por los helpers históricos de
// cada componente (`placeMenu`, `placeActionMenu`, `popoverPosition`…); se borraron porque ya sólo
// los usaban los tests, y sus casos quedaron acá contra el motor.
import { describe, expect, it } from "vitest";
import { clampMenuPosition } from "../../hooks/rightClick";
import { TOUR_PLACEMENT, TOUR_POP_HEIGHT, TOUR_POP_WIDTH, type Rect } from "../feedback/tourLogic";
import { AUTOCOMPLETE_MENU_PLACEMENT } from "../inputs/autocompleteLogic";
import { SELECT_MENU_PLACEMENT } from "../inputs/selectLogic";
import { resolveTooltipSide } from "./KapiTooltip";
import { ACTION_MENU_PLACEMENT } from "./menuButtonLogic";
import { placePopover, type KapiPopoverSize } from "./popoverLogic";

/** Separación que usan KapiSelect, KapiAutocomplete y KapiMenuButton (`MENU_GAP`). */
const MENU_GAP = 6;
const UNBOUNDED = Number.POSITIVE_INFINITY;

type FieldRect = { top: number; bottom: number; left: number; width: number };
const fieldAnchor = (rect: FieldRect) => ({
  ...rect,
  right: rect.left + rect.width,
  height: rect.bottom - rect.top
});

/** Menú de KapiSelect: sólo importa el alto medido (el ancho sale del control). */
const selectMenu = (rect: FieldRect, menuHeight: number, viewportHeight: number, gap = MENU_GAP) =>
  placePopover(
    fieldAnchor(rect),
    { width: 0, height: menuHeight },
    { width: UNBOUNDED, height: viewportHeight },
    { ...SELECT_MENU_PLACEMENT, offset: gap }
  );

/** Menú de KapiAutocomplete. */
const autocompleteMenu = (rect: FieldRect, menuHeight: number, viewportHeight: number, gap = MENU_GAP) =>
  placePopover(
    fieldAnchor(rect),
    { width: 0, height: menuHeight },
    { width: UNBOUNDED, height: viewportHeight },
    { ...AUTOCOMPLETE_MENU_PLACEMENT, offset: gap }
  );

type ButtonRect = { top: number; bottom: number; left: number; right: number };
/** Menú de KapiMenuButton (`drop` = `prefer`). */
const actionMenu = (
  rect: ButtonRect,
  menu: KapiPopoverSize,
  viewport: KapiPopoverSize,
  prefer: "down" | "up" = "down",
  extra: { offset?: number; margin?: number } = {}
) =>
  placePopover({ ...rect, width: rect.right - rect.left, height: rect.bottom - rect.top }, menu, viewport, {
    ...ACTION_MENU_PLACEMENT,
    side: prefer === "up" ? "top" : "bottom",
    offset: MENU_GAP,
    ...extra
  });

/** Popover de KapiTour (el componente mide con `estimate` = tamaño por defecto). */
const tourPopover = (
  rect: Rect | null,
  viewport: KapiPopoverSize,
  size: KapiPopoverSize = { width: TOUR_POP_WIDTH, height: TOUR_POP_HEIGHT }
) => placePopover(rect, size, viewport, { ...TOUR_PLACEMENT, width: { max: size.width } });

describe("KapiSelect (SELECT_MENU_PLACEMENT)", () => {
  const rect = { top: 100, bottom: 130, left: 50, width: 200 };
  it("abajo con gap 6 y ancho del control", () => {
    expect(selectMenu(rect, 150, 800)).toMatchObject({ top: 136, left: 50, width: 200, side: "bottom" });
    expect(selectMenu({ top: 100, bottom: 140, left: 20, width: 200 }, 150, 800)).toMatchObject({
      top: 146,
      left: 20,
      width: 200,
      side: "bottom"
    });
  });
  it("no entra abajo y arriba hay más lugar: arriba", () => {
    expect(selectMenu({ ...rect, top: 700, bottom: 730 }, 150, 800)).toMatchObject({
      top: 544,
      left: 50,
      width: 200,
      side: "top"
    });
    expect(selectMenu({ top: 600, bottom: 640, left: 0, width: 100 }, 200, 700)).toMatchObject({
      top: 394,
      side: "top"
    });
  });
  it("no entra abajo y arriba hay menos lugar: se queda abajo", () => {
    expect(selectMenu({ ...rect, top: 60, bottom: 90 }, 760, 800)).toMatchObject({ top: 96, side: "bottom" });
    expect(selectMenu({ top: 10, bottom: 50, left: 0, width: 100 }, 400, 200).side).toBe("bottom");
  });
  it("desborda los dos lados: arriba con top acotado a 0", () => {
    expect(selectMenu({ ...rect, top: 500, bottom: 530 }, 900, 800)).toMatchObject({ top: 0, side: "top" });
  });
  it("sin medir (alto 0) no da vuelta", () => {
    expect(selectMenu({ ...rect, top: 790, bottom: 800 }, 0, 800)).toMatchObject({
      top: 806,
      side: "bottom"
    });
  });
  it("ancho inválido → 0; gap configurable; sin acotar en horizontal", () => {
    expect(selectMenu({ ...rect, width: -5 }, 10, 800).width).toBe(0);
    expect(selectMenu({ ...rect, width: Number.POSITIVE_INFINITY }, 10, 800).width).toBe(0);
    expect(selectMenu({ ...rect, width: Number.NaN }, 0, 800).width).toBe(0);
    expect(selectMenu(rect, 10, 800, 0).top).toBe(130);
    expect(selectMenu({ ...rect, left: -40 }, 10, 800).left).toBe(-40);
  });
});

describe("KapiAutocomplete (AUTOCOMPLETE_MENU_PLACEMENT)", () => {
  const rect = { top: 700, bottom: 730, left: 40, width: 300 };
  it("abajo cuando entra, con el ancho del input", () => {
    expect(autocompleteMenu({ ...rect, top: 100, bottom: 130 }, 200, 800)).toMatchObject({
      top: 136,
      left: 40,
      width: 300,
      side: "bottom"
    });
  });
  it("sin lugar abajo y más lugar arriba: abre hacia arriba", () => {
    expect(autocompleteMenu(rect, 200, 800)).toMatchObject({ top: 494, left: 40, width: 300, side: "top" });
  });
  it("sin medir (alto 0) no da vuelta ni acota, aunque quede fuera del viewport", () => {
    expect(autocompleteMenu(rect, 0, 800).side).toBe("bottom");
    expect(
      autocompleteMenu({ ...rect, top: 4970, bottom: 5000, left: 10, width: 120 }, 0, 800, 0)
    ).toMatchObject({ top: 5000, left: 10, width: 120, side: "bottom" });
  });
  it("ancho cero, negativo o no finito → 0; offsets negativos se conservan", () => {
    expect(autocompleteMenu({ top: 20, bottom: 50, left: 5, width: 0 }, 0, 800, 0)).toMatchObject({
      top: 50,
      left: 5,
      width: 0
    });
    expect(autocompleteMenu({ top: -34, bottom: -4, left: -20, width: -10 }, 0, 800).width).toBe(0);
    expect(autocompleteMenu({ top: 0, bottom: 0, left: 0, width: Number.NaN }, 0, 800).width).toBe(0);
    expect(autocompleteMenu({ top: 0, bottom: 0, left: 0, width: UNBOUNDED }, 0, 800).width).toBe(0);
    expect(autocompleteMenu({ top: -34, bottom: -4, left: -20, width: 10 }, 0, 800, 0)).toMatchObject({
      top: -4,
      left: -20,
      width: 10
    });
  });
});

describe("KapiMenuButton (ACTION_MENU_PLACEMENT)", () => {
  const vp = { width: 1000, height: 800 };
  const menu = { width: 160, height: 120 };
  const rect = { top: 100, bottom: 130, left: 100, right: 200 };
  it("mitad izquierda: abajo, alineado a la izquierda", () => {
    expect(actionMenu(rect, menu, vp)).toMatchObject({ top: 136, left: 100, side: "bottom", align: "start" });
    expect(
      actionMenu(
        { top: 100, bottom: 130, left: 40, right: 140 },
        { width: 220, height: 200 },
        {
          width: 1400,
          height: 800
        }
      )
    ).toMatchObject({ top: 136, left: 40, side: "bottom", align: "start" });
  });
  it("mitad derecha: alineado al borde derecho del disparador", () => {
    expect(actionMenu({ ...rect, left: 700, right: 800 }, menu, vp)).toMatchObject({
      left: 640,
      align: "end"
    });
    expect(
      actionMenu(
        { top: 100, bottom: 130, left: 1280, right: 1380 },
        { width: 220, height: 200 },
        {
          width: 1400,
          height: 800
        }
      )
    ).toMatchObject({ top: 136, left: 1160, side: "bottom", align: "end" });
  });
  it("alineado a la izquierda desbordaría por derecha: se alinea a la derecha", () => {
    expect(
      actionMenu({ top: 100, bottom: 130, left: 600, right: 700 }, { width: 650, height: 200 }, vp).align
    ).toBe("end");
  });
  it("a la derecha desbordaría por izquierda: queda a la izquierda y se acota al viewport", () => {
    // El motor elige el borde y después `shift` lo mete en el viewport con margen 8.
    expect(actionMenu({ ...rect, left: 520, right: 540 }, { width: 600, height: 120 }, vp)).toMatchObject({
      left: 392,
      align: "start"
    });
    expect(
      actionMenu({ ...rect, left: 100, right: 120 }, { width: 450, height: 50 }, { width: 500, height: 800 })
    ).toMatchObject({ left: 42, align: "start" });
    expect(
      actionMenu(
        { top: 100, bottom: 130, left: 10, right: 60 },
        { width: 220, height: 200 },
        {
          width: 100,
          height: 800
        }
      ).align
    ).toBe("start");
  });
  it("prefer up: arriba si entra", () => {
    expect(actionMenu({ ...rect, top: 400, bottom: 430 }, menu, vp, "up")).toMatchObject({
      top: 274,
      side: "top"
    });
  });
  it("prefer up: baja si no entra arriba y abajo hay más lugar", () => {
    expect(actionMenu({ ...rect, top: 50, bottom: 80 }, menu, vp, "up")).toMatchObject({
      top: 86,
      side: "bottom"
    });
  });
  it("prefer up: no entra en ninguno pero arriba hay más o igual: arriba con top 0", () => {
    expect(
      actionMenu({ ...rect, top: 500, bottom: 530 }, { width: 160, height: 900 }, vp, "up")
    ).toMatchObject({ top: 0, side: "top" });
    expect(
      actionMenu({ ...rect, top: 400, bottom: 400 }, { width: 160, height: 900 }, vp, "up")
    ).toMatchObject({ top: 0, side: "top" });
  });
  it("prefer down: da vuelta arriba cerca del borde inferior", () => {
    expect(actionMenu({ ...rect, top: 700, bottom: 730 }, menu, vp)).toMatchObject({ top: 574, side: "top" });
    expect(
      actionMenu(
        { top: 600, bottom: 630, left: 10, right: 110 },
        { width: 220, height: 300 },
        {
          width: 1400,
          height: 700
        }
      )
    ).toMatchObject({ top: 294, left: 10, side: "top", align: "start" });
  });
  it("no entra en ninguno pero abajo hay más lugar: abajo", () => {
    expect(actionMenu(rect, { width: 220, height: 900 }, vp).side).toBe("bottom");
  });
  it("sin medir (0x0): abajo; la mitad decide la alineación", () => {
    expect(
      actionMenu({ top: 790, bottom: 800, left: 900, right: 950 }, { width: 0, height: 0 }, vp)
    ).toMatchObject({ top: 806, left: 950, side: "bottom", align: "end" });
  });
  it("gap y margin configurables", () => {
    expect(actionMenu(rect, menu, vp, "down", { offset: 0 }).top).toBe(130);
    expect(actionMenu({ ...rect, left: 0, right: 160 }, menu, vp, "down", { margin: 0 })).toMatchObject({
      align: "start",
      left: 0
    });
  });
});

describe("clampMenuPosition (KapiContextMenu, ancla punto)", () => {
  const vp = { width: 1000, height: 800 };
  it("acota ambos ejes y nunca da vuelta", () => {
    expect(clampMenuPosition(100, 100, { width: 200, height: 300 }, vp)).toEqual({ left: 100, top: 100 });
    expect(clampMenuPosition(950, 700, { width: 200, height: 300 }, vp)).toEqual({ left: 792, top: 492 });
    expect(clampMenuPosition(-5, -5, { width: 200, height: 300 }, vp)).toEqual({ left: 8, top: 8 });
    expect(clampMenuPosition(500, 500, { width: 1200, height: 900 }, vp)).toEqual({ left: 8, top: 8 });
    expect(clampMenuPosition(999, 799, { width: 10, height: 10 }, vp, 0)).toEqual({ left: 990, top: 790 });
  });
  it("da lo mismo que el reemplazo que indica su @deprecated", () => {
    const size = { width: 200, height: 300 };
    for (const [x, y, margin] of [
      [100, 100, 8],
      [950, 700, 8],
      [-5, -5, 8],
      [999, 799, 0]
    ] as const) {
      const p = placePopover({ x, y }, size, vp, { offset: 0, flip: false, shift: "both", margin });
      expect({ left: p.left, top: p.top }).toEqual(clampMenuPosition(x, y, size, vp, margin));
    }
  });
});

describe("KapiTour (TOUR_PLACEMENT)", () => {
  const vp = { width: 1000, height: 800 };
  const rect = (r: { top: number; bottom: number; left: number }): Rect => ({
    ...r,
    right: r.left + 100,
    width: 100,
    height: r.bottom - r.top
  });
  it("abajo con gap 12 y ancho 300", () => {
    expect(tourPopover(rect({ top: 100, bottom: 130, left: 200 }), vp)).toMatchObject({
      top: 142,
      left: 200,
      width: 300
    });
  });
  it("no entra abajo: arriba aunque arriba haya menos lugar, con piso 12", () => {
    expect(tourPopover(rect({ top: 700, bottom: 730, left: 200 }), vp).top).toBe(508);
    expect(tourPopover(rect({ top: 600, bottom: 640, left: 200 }), { width: 1000, height: 700 }).top).toBe(
      600 - TOUR_POP_HEIGHT - 12
    );
    expect(tourPopover(rect({ top: 100, bottom: 700, left: 200 }), vp).top).toBe(12);
  });
  it("horizontal acotado con 12; se achica en pantallas angostas", () => {
    expect(tourPopover(rect({ top: 0, bottom: 10, left: 900 }), vp).left).toBe(688);
    expect(tourPopover(rect({ top: 0, bottom: 10, left: -50 }), vp).left).toBe(12);
    expect(tourPopover(rect({ top: 0, bottom: 10, left: 0 }), { width: 320, height: 600 }).width).toBe(296);
  });
  it("sin ancla: arriba a la izquierda (24), acotado en viewports angostos", () => {
    expect(tourPopover(null, vp)).toMatchObject({ top: 24, left: 24, width: 300 });
    expect(tourPopover(null, { width: 200, height: 800 })).toMatchObject({ top: 24, left: 12, width: 176 });
    expect(tourPopover(null, { width: 10, height: 800 })).toMatchObject({ top: 24, left: 12, width: 0 });
  });
  it("tamaño propio; tamaño 0 igual da vuelta si el gap no entra", () => {
    expect(
      tourPopover(rect({ top: 700, bottom: 730, left: 0 }), vp, { width: 200, height: 50 })
    ).toMatchObject({ top: 742, left: 12, width: 200 });
    expect(tourPopover(rect({ top: 780, bottom: 790, left: 0 }), vp, { width: 0, height: 0 }).top).toBe(768);
  });
});

describe("resolveTooltipSide (KapiTooltip) — lo que no cambia", () => {
  it("right y top conservan su resolución", () => {
    expect(resolveTooltipSide("right", { top: 100, right: 100 }, "Hola", 1200)).toBe("right");
    expect(resolveTooltipSide("right", { top: 100, right: 1150 }, "Hola", 1200)).toBe("left");
    expect(resolveTooltipSide("top", { top: 44, right: 0 }, "Hola", 1200)).toBe("top");
    expect(resolveTooltipSide("top", { top: 43, right: 0 }, "Hola", 1200)).toBe("bottom");
  });
});
