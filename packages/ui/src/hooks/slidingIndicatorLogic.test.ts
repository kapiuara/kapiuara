import { describe, expect, it } from "vitest";
import { slidingIndicatorBox } from "./slidingIndicatorLogic";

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
});
