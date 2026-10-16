import { describe, expect, it } from "vitest";
import { originWithinCard, rectCenter } from "./growOriginLogic";

describe("rectCenter", () => {
  it("devuelve el centro del rect", () => {
    expect(rectCenter({ left: 100, top: 50, width: 40, height: 20 })).toEqual({ x: 120, y: 60 });
  });
});

describe("originWithinCard", () => {
  const card = { left: 200, top: 100, width: 400, height: 300 };

  it("convierte a coordenadas locales de la tarjeta", () => {
    expect(originWithinCard({ x: 250, y: 150 }, card)).toEqual({ x: 50, y: 50 });
  });

  it("acota a 0 cuando el disparador queda arriba/izquierda", () => {
    expect(originWithinCard({ x: 10, y: 5 }, card)).toEqual({ x: 0, y: 0 });
  });

  it("acota al ancho/alto cuando queda abajo/derecha", () => {
    expect(originWithinCard({ x: 5000, y: 5000 }, card)).toEqual({ x: 400, y: 300 });
  });

  it("tarjeta de tamaño 0 no produce negativos", () => {
    expect(originWithinCard({ x: 5, y: 5 }, { left: 0, top: 0, width: 0, height: 0 })).toEqual({
      x: 0,
      y: 0
    });
  });
});
