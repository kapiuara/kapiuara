import { describe, expect, it } from "vitest";
import { slidingIndicatorBox, unscaleRect } from "./slidingIndicatorLogic";

describe("slidingIndicatorBox", () => {
  const container = { left: 100, top: 50, width: 400, height: 40 };
  const item = { left: 130, top: 54, width: 80.4, height: 32.2 };

  it("calcula el offset relativo al contenedor y redondea", () => {
    expect(slidingIndicatorBox(item, container)).toEqual({ x: 30, y: 4, width: 80, height: 32 });
  });
  it("calcula la caja en un layout vertical", () => {
    const box = slidingIndicatorBox(
      { left: 20, top: 100, width: 76, height: 50 },
      { left: 10, top: 40, width: 92, height: 600 }
    );
    expect(box).toEqual({ x: 10, y: 60, width: 76, height: 50 });
  });
  it("suma el scroll del contenedor", () => {
    expect(slidingIndicatorBox(item, container, { left: 20, top: 3 })).toEqual({
      x: 50,
      y: 7,
      width: 80,
      height: 32
    });
  });
  it("resta el borde del contenedor", () => {
    expect(slidingIndicatorBox(item, container, { left: 0, top: 0 }, { left: 1, top: 2 })).toEqual({
      x: 29,
      y: 2,
      width: 80,
      height: 32
    });
  });
  it("suma el scroll y resta el borde a la vez", () => {
    const box = slidingIndicatorBox(
      { left: 50, top: 0, width: 60, height: 40 },
      { left: 0, top: 0, width: 300, height: 56 },
      { left: 120, top: 0 },
      { left: 0, top: 1 }
    );
    expect(box).toEqual({ x: 170, y: -1, width: 60, height: 40 });
  });
  it("RTL con scroll: el scrollLeft negativo (Chrome/Firefox/Safari) deja el indicador sobre el ítem", () => {
    // Medido en Chrome: contenedor RTL de 200px con borde de 3px, scrolleado 150px hacia el fin
    // (scrollLeft -150). El `left: 0` del indicador es el borde izquierdo del padding-box SIN
    // scrollear, así que la misma cuenta que en LTR lo deja exactamente sobre el ítem.
    const box = slidingIndicatorBox(
      { left: 939, top: 0, width: 80, height: 21 },
      { left: 1075, top: 0, width: 206, height: 27 },
      { left: -150, top: 0 },
      { left: 3, top: 3 }
    );
    expect(box.x).toBe(939 - 1075 - 3 - 150);
    // El indicador cae en 1075 + 3 - (-150) + x = 939: el borde del ítem.
    expect(1075 + 3 + 150 + box.x).toBe(939);
  });
});

describe("unscaleRect", () => {
  it("returns the item inside its container without the running scale", () => {
    const outer = { left: 108, top: 52, width: 384, height: 96 };
    const item = { left: 204, top: 76, width: 96, height: 48 };
    expect(unscaleRect(item, outer, { width: 400, height: 100 })).toEqual({
      left: 100,
      top: 25,
      width: 100,
      height: 50
    });
  });
  it("leaves an unscaled or unmeasured item as it is", () => {
    const item = { left: 30, top: 4, width: 80.4, height: 32.2 };
    expect(
      unscaleRect(item, { left: 0, top: 0, width: 400, height: 40 }, { width: 400, height: 40 })
    ).toEqual(item);
    expect(unscaleRect(item, { left: 0, top: 0, width: 0, height: 0 }, { width: 0, height: 0 })).toEqual(
      item
    );
  });
});
