import { describe, expect, it } from "vitest";
import {
  clampViewport,
  doubleTapScale,
  fitScale,
  fitViewport,
  panBounds,
  pinchCenter,
  pinchDistance,
  VIEWPORT_IDENTITY,
  zoomAt
} from "./viewportLogic";

const LIM = { min: 0.5, max: 4 };
const CONTENIDO = { width: 400, height: 200 };
const MARCO = { width: 200, height: 200 };

describe("fitScale", () => {
  it("toma la MENOR de las dos razones, para que entre entero sin deformarse", () => {
    // 200/400 = 0.5 contra 200/200 = 1: gana 0.5, si no el alto se saldría.
    expect(fitScale(CONTENIDO, MARCO)).toBe(0.5);
  });

  it("un contenido más chico que el marco se agranda hasta llenarlo", () => {
    expect(fitScale({ width: 100, height: 100 }, { width: 300, height: 300 })).toBe(3);
  });

  it("un lado en cero no divide por cero ni devuelve infinito", () => {
    for (const par of [
      [{ width: 0, height: 10 }, MARCO],
      [CONTENIDO, { width: 0, height: 10 }],
      [{ width: NaN, height: 10 }, MARCO]
    ] as const) {
      expect(fitScale(par[0], par[1])).toBe(1);
    }
  });
});

describe("panBounds", () => {
  it("el margen es la mitad de lo que sobra de cada lado", () => {
    expect(panBounds(CONTENIDO, MARCO, 1)).toEqual({ width: 100, height: 0 });
  });

  it("un contenido MÁS CHICO que el marco no se puede arrastrar", () => {
    // Si se pudiera, una foto chica se iría de la pantalla y habría que buscarla.
    expect(panBounds({ width: 50, height: 50 }, MARCO, 1)).toEqual({ width: 0, height: 0 });
  });

  it("acercar agranda el margen", () => {
    expect(panBounds(CONTENIDO, MARCO, 2).width).toBe(300);
  });
});

describe("clampViewport", () => {
  it("acota la escala a sus límites", () => {
    expect(clampViewport({ scale: 10, x: 0, y: 0 }, CONTENIDO, MARCO, LIM).scale).toBe(4);
    expect(clampViewport({ scale: 0.01, x: 0, y: 0 }, CONTENIDO, MARCO, LIM).scale).toBe(0.5);
  });

  it("acota el desplazamiento a lo que el contenido permite", () => {
    const r = clampViewport({ scale: 1, x: 9999, y: 9999 }, CONTENIDO, MARCO, LIM);
    expect(r.x).toBe(100);
    expect(r.y).toBe(0);
  });

  it("valores no finitos caen en algo usable en vez de propagar NaN", () => {
    const r = clampViewport({ scale: NaN, x: NaN, y: NaN }, CONTENIDO, MARCO, LIM);
    expect(Number.isFinite(r.scale)).toBe(true);
    expect(r.x).toBe(0);
  });

  it("un rango invertido no rompe: el máximo nunca queda bajo el mínimo", () => {
    const r = clampViewport({ scale: 2, x: 0, y: 0 }, CONTENIDO, MARCO, { min: 3, max: 1 });
    expect(r.scale).toBe(3);
  });
});

describe("zoomAt", () => {
  it("deja QUIETO el punto bajo el cursor, que es la razón de existir de la función", () => {
    const grande = { width: 1000, height: 1000 };
    const marco = { width: 200, height: 200 };
    const punto = { x: 50, y: 0 };
    const antes = { scale: 1, x: 0, y: 0 };
    const despues = zoomAt(antes, 2, punto, grande, marco, { min: 0.5, max: 8 });

    // El punto del contenido que estaba bajo el cursor: (punto - x) / scale.
    const contenidoAntes = (punto.x - antes.x) / antes.scale;
    const contenidoDespues = (punto.x - despues.x) / despues.scale;
    expect(contenidoDespues).toBeCloseTo(contenidoAntes, 6);
  });

  it("acercar desde el centro con el cursor en el centro no corre nada", () => {
    const grande = { width: 1000, height: 1000 };
    const r = zoomAt({ scale: 1, x: 0, y: 0 }, 2, { x: 0, y: 0 }, grande, MARCO, { min: 1, max: 4 });
    expect(r.x).toBe(0);
    expect(r.y).toBe(0);
  });

  it("la misma escala devuelve el estado acotado, no uno nuevo distinto", () => {
    const r = zoomAt({ scale: 1, x: 9999, y: 0 }, 1, { x: 10, y: 0 }, CONTENIDO, MARCO, LIM);
    expect(r.scale).toBe(1);
    expect(r.x).toBe(100);
  });

  it("respeta los límites aunque se pida más", () => {
    const r = zoomAt(VIEWPORT_IDENTITY, 99, { x: 0, y: 0 }, CONTENIDO, MARCO, LIM);
    expect(r.scale).toBe(4);
  });
});

describe("fitViewport", () => {
  it("ajusta y centra", () => {
    expect(fitViewport(CONTENIDO, MARCO, LIM)).toEqual({ scale: 0.5, x: 0, y: 0 });
  });

  it("si el ajuste cae fuera de los límites, se acota", () => {
    expect(fitViewport(CONTENIDO, MARCO, { min: 1, max: 4 }).scale).toBe(1);
  });
});

describe("doubleTapScale", () => {
  it("desde el ajuste, acerca", () => {
    expect(doubleTapScale(0.5, 0.5, LIM)).toBe(1);
  });

  it("ya acercado, vuelve al ajuste: un solo gesto para ir y volver", () => {
    expect(doubleTapScale(2, 0.5, LIM)).toBe(0.5);
  });

  it("nunca acerca más allá del máximo", () => {
    expect(doubleTapScale(1, 1, { min: 1, max: 1.5 })).toBe(1.5);
  });
});

describe("pinchDistance / pinchCenter", () => {
  it("mide la separación de dos dedos", () => {
    expect(
      pinchDistance([
        { x: 0, y: 0 },
        { x: 3, y: 4 }
      ])
    ).toBe(5);
  });

  it("con menos de dos puntos devuelve 0, para distinguir «no hay gesto» sin mirar la longitud", () => {
    expect(pinchDistance([])).toBe(0);
    expect(pinchDistance([{ x: 1, y: 1 }])).toBe(0);
  });

  it("el centro es el punto medio", () => {
    expect(
      pinchCenter([
        { x: 0, y: 0 },
        { x: 10, y: 20 }
      ])
    ).toEqual({ x: 5, y: 10 });
  });

  it("sin dos dedos, el origen", () => {
    expect(pinchCenter([{ x: 4, y: 4 }])).toEqual({ x: 0, y: 0 });
  });
});
