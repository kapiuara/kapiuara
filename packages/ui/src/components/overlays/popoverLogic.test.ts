import { describe, expect, it } from "vitest";
import { isOutsidePopover, placePopover } from "./popoverLogic";

const vp = { width: 1000, height: 800 };
const anchor = { top: 100, bottom: 130, left: 200, right: 300, width: 100, height: 30 };
const pop = { width: 160, height: 120 };

describe("placePopover", () => {
  it("default: abajo, alineado al inicio, con offset 6", () => {
    expect(placePopover(anchor, pop, vp)).toEqual({ top: 136, left: 200, side: "bottom", align: "start" });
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
