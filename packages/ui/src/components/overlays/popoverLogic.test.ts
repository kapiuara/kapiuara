import { describe, expect, it } from "vitest";
import {
  isOutsidePopover,
  placePopover,
  popoverMaxHeight,
  samePlacement,
  shiftIntoView
} from "./popoverLogic";

const vp = { width: 1000, height: 800 };
const anchor = { top: 100, bottom: 130, left: 200, right: 300, width: 100, height: 30 };
const pop = { width: 160, height: 120 };

describe("placePopover", () => {
  it("default: abajo, alineado al inicio, con offset 6", () => {
    expect(placePopover(anchor, pop, vp)).toEqual({
      top: 136,
      left: 200,
      side: "bottom",
      align: "start",
      centerX: 280
    });
  });
  it("align center y end", () => {
    expect(placePopover(anchor, pop, vp, { align: "center" }).left).toBe(170);
    expect(placePopover(anchor, pop, vp, { align: "end" }).left).toBe(140);
  });
  it("abajo no entra y arriba hay más lugar: da vuelta arriba", () => {
    const low = { ...anchor, top: 700, bottom: 730 };
    expect(placePopover(low, pop, vp)).toMatchObject({ top: 574, side: "top" });
  });
  it("abajo no entra pero arriba hay menos lugar: se queda abajo", () => {
    const a = { ...anchor, top: 60, bottom: 90 };
    expect(placePopover(a, { width: 160, height: 760 }, vp).side).toBe("bottom");
  });
  it("arriba pedido y no entra: baja si abajo hay más lugar; top nunca negativo", () => {
    expect(placePopover(anchor, pop, vp, { side: "top" })).toMatchObject({ side: "bottom", top: 136 });
    const tall = { width: 160, height: 900 };
    expect(placePopover({ ...anchor, top: 500, bottom: 530 }, tall, vp, { side: "top" }).top).toBe(0);
  });
  it("lados: right y left, con flip horizontal", () => {
    expect(placePopover(anchor, pop, vp, { side: "right" })).toMatchObject({
      left: 306,
      top: 100,
      side: "right"
    });
    expect(placePopover(anchor, pop, vp, { side: "left" })).toMatchObject({ left: 34, side: "left" });
    const nearLeft = { ...anchor, left: 20, right: 60 };
    expect(placePopover(nearLeft, pop, vp, { side: "left" })).toMatchObject({ left: 66, side: "right" });
  });
  it("el eje cruzado se acota al viewport con margen 8", () => {
    const nearRight = { ...anchor, left: 950, right: 990 };
    expect(placePopover(nearRight, pop, vp).left).toBe(832);
    const nearLeft = { ...anchor, left: -30, right: 10 };
    expect(placePopover(nearLeft, pop, vp).left).toBe(8);
  });
  it("popover más ancho que el viewport: queda en el margen", () => {
    expect(placePopover(anchor, { width: 1200, height: 50 }, vp).left).toBe(8);
  });
  it("sin medir (0x0) no da vuelta", () => {
    const low = { ...anchor, top: 790, bottom: 800 };
    expect(placePopover(low, { width: 0, height: 0 }, vp).side).toBe("bottom");
  });
  it("offset y margin configurables", () => {
    expect(placePopover(anchor, pop, vp, { offset: 0 }).top).toBe(130);
    expect(placePopover({ ...anchor, left: 990, right: 999 }, pop, vp, { margin: 0 }).left).toBe(840);
  });
});

describe("placePopover: opciones del motor", () => {
  it("flip if-overflow: da vuelta aunque del otro lado haya menos lugar, incluso sin medir", () => {
    const a = { ...anchor, top: 60, bottom: 90 };
    expect(placePopover(a, { width: 160, height: 760 }, vp, { flip: "if-overflow" }).side).toBe("top");
    const low = { ...anchor, top: 790, bottom: 798 };
    expect(placePopover(low, { width: 0, height: 0 }, vp, { flip: "if-overflow" }).side).toBe("top");
  });
  it("flip false: nunca da vuelta", () => {
    const low = { ...anchor, top: 700, bottom: 730 };
    expect(placePopover(low, pop, vp, { flip: false })).toMatchObject({ side: "bottom", top: 736 });
  });
  it("mainMin: piso del lado de arriba/izquierda", () => {
    const tall = { width: 160, height: 900 };
    expect(
      placePopover({ ...anchor, top: 500, bottom: 530 }, tall, vp, { side: "top", mainMin: 12 }).top
    ).toBe(12);
  });
  it("shift false no acota; shift both acota también el eje principal", () => {
    const nearRight = { ...anchor, left: 950, right: 990 };
    expect(placePopover(nearRight, pop, vp, { shift: false }).left).toBe(950);
    const low = { ...anchor, top: 760, bottom: 790 };
    expect(placePopover(low, pop, vp, { flip: false, shift: "both" }).top).toBe(800 - 120 - 8);
  });
  it("ancla punto: un rect de 0×0", () => {
    expect(placePopover({ x: 300, y: 200 }, pop, vp, { offset: 0 })).toMatchObject({ top: 200, left: 300 });
    expect(
      placePopover({ x: 990, y: 790 }, pop, vp, { offset: 0, flip: false, shift: "both" })
    ).toMatchObject({
      top: 672,
      left: 832
    });
  });
  it("un DOMRect (que trae x/y) sigue siendo un rect, no un punto", () => {
    const domRect = { ...anchor, x: 200, y: 100 };
    expect(placePopover(domRect, pop, vp)).toMatchObject({ top: 136, left: 200 });
  });
  it("ancla null: en fallback (default margin, margin) sin offset", () => {
    expect(placePopover(null, pop, vp)).toMatchObject({ top: 8, left: 8, side: "bottom" });
    expect(placePopover(null, pop, vp, { fallback: { x: 24, y: 30 }, offset: 50 })).toMatchObject({
      top: 30,
      left: 24
    });
  });
  it("width anchor / min-anchor / {max}", () => {
    expect(placePopover(anchor, pop, vp, { width: "anchor" })).toMatchObject({ width: 100, centerX: 250 });
    expect(placePopover({ ...anchor, width: Number.NaN }, pop, vp, { width: "anchor" }).width).toBe(0);
    expect(placePopover(anchor, { width: 40, height: 10 }, vp, { width: "min-anchor" })).toMatchObject({
      minWidth: 100,
      centerX: 250
    });
    expect(placePopover(anchor, pop, vp, { width: { max: 300 } }).width).toBe(300);
    expect(placePopover(anchor, pop, { width: 200, height: 800 }, { width: { max: 300 } }).width).toBe(184);
  });
  it("align auto: fin del ancla en la mitad derecha; inicio si al fin desborda", () => {
    const right = { ...anchor, left: 700, right: 800 };
    expect(placePopover(right, pop, vp, { align: "auto" })).toMatchObject({ align: "end", left: 640 });
    expect(placePopover(anchor, pop, vp, { align: "auto" })).toMatchObject({ align: "start", left: 200 });
  });
  it("dir rtl espeja inicio/fin en horizontal; ltr por defecto no cambia nada", () => {
    expect(placePopover(anchor, pop, vp, { dir: "rtl" })).toMatchObject({ align: "start", left: 140 });
    expect(placePopover(anchor, pop, vp, { dir: "rtl", align: "end" })).toMatchObject({
      align: "end",
      left: 200
    });
    expect(placePopover(anchor, pop, vp, { side: "right", dir: "rtl" }).top).toBe(100);
  });
});

describe("samePlacement", () => {
  const p = placePopover(anchor, pop, vp);
  it("compara posición, lado, alineación y anchos", () => {
    expect(samePlacement(p, { ...p })).toBe(true);
    expect(samePlacement(p, { ...p, top: 1 })).toBe(false);
    expect(samePlacement(p, { ...p, width: 10 })).toBe(false);
    // Annotation usa centerX como left: con left clampeado igual, un ancho distinto lo cambia.
    expect(samePlacement({ ...p, centerX: 50 }, { ...p, centerX: 70 })).toBe(false);
    expect(samePlacement(null, null)).toBe(true);
    expect(samePlacement(p, null)).toBe(false);
  });
});

describe("shiftIntoView", () => {
  it("acota a [margin, viewport - size - margin]", () => {
    expect(shiftIntoView(950, 160, 1000)).toBe(832);
    expect(shiftIntoView(-5, 160, 1000)).toBe(8);
    expect(shiftIntoView(0, 2000, 1000)).toBe(8);
    expect(shiftIntoView(100, 160, 1000)).toBe(100);
    expect(shiftIntoView(999, 10, 1000, 0)).toBe(990);
  });
});

describe("isOutsidePopover", () => {
  const inside = { contains: (n: unknown) => n === "in" };
  const anchorNode = { contains: (n: unknown) => n === "anchor" };
  it("afuera sólo si el target no está en el popover ni en el ancla", () => {
    expect(isOutsidePopover("x" as never, [inside, anchorNode])).toBe(true);
    expect(isOutsidePopover("in" as never, [inside, anchorNode])).toBe(false);
    expect(isOutsidePopover("anchor" as never, [inside, anchorNode])).toBe(false);
  });
  it("nodos nulos se ignoran; target nulo no es afuera", () => {
    expect(isOutsidePopover("x" as never, [null, inside])).toBe(true);
    expect(isOutsidePopover(null, [inside])).toBe(false);
  });
});

describe("placePopover with the keyboard open (viewport.top)", () => {
  const visible = { width: 390, height: 440, top: 100 };
  const field = { top: 300, bottom: 320, left: 20, right: 220, width: 200, height: 20 };
  it("measures the room above from the visible top", () => {
    // 200 above, 120 below: neither fits 264, above has more.
    expect(placePopover(field, { width: 200, height: 264 }, visible).side).toBe("top");
    expect(placePopover({ ...field, top: 150, bottom: 170 }, { width: 200, height: 264 }, visible).side).toBe(
      "bottom"
    );
  });
  it("never leaves the visible area, even if the anchor did", () => {
    const hidden = { ...field, top: 700, bottom: 720 };
    const { top } = placePopover(hidden, { width: 200, height: 150 }, visible);
    expect(top).toBeGreaterThanOrEqual(100);
    expect(top + 150).toBeLessThanOrEqual(440);
  });
});

describe("popoverMaxHeight", () => {
  const vp = { width: 390, height: 780 };
  const field = { top: 300, bottom: 320, left: 20, right: 220, width: 200, height: 20 };
  it("is the room on its side, or the whole visible height when it may cover the anchor", () => {
    expect(popoverMaxHeight(field, "bottom", vp)).toBe(780 - 320 - 6 - 8);
    expect(popoverMaxHeight(field, "top", vp)).toBe(300 - 6 - 8);
    expect(popoverMaxHeight(field, "bottom", vp, { shift: "both" })).toBe(780 - 16);
    expect(popoverMaxHeight(field, "right", vp)).toBe(780 - 16);
    expect(popoverMaxHeight(null, "bottom", vp)).toBe(780 - 16);
  });
  it("discounts the top hidden by the keyboard and keeps a usable minimum", () => {
    expect(popoverMaxHeight(field, "top", { ...vp, height: 440, top: 100 })).toBe(200 - 14);
    expect(popoverMaxHeight(field, "bottom", { ...vp, height: 340 })).toBe(96);
  });
});
