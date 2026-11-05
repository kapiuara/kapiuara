import { describe, expect, it } from "vitest";
import {
  anchoredScrollTop,
  computeWindow,
  measuredLayout,
  mergeMeasured,
  nextVirtualScroll,
  resolveSizes,
  scrollTopToReveal,
  sizesFromBoxes,
  uniformLayout
} from "./virtualListLogic";

describe("layouts", () => {
  it("uniforme: offset e índice por aritmética", () => {
    const l = uniformLayout(100, 40);
    expect(l.total).toBe(4000);
    expect(l.offsetOf(3)).toBe(120);
    expect(l.indexAt(119)).toBe(2);
    expect(l.indexAt(120)).toBe(3);
    expect(l.indexAt(-5)).toBe(0);
  });

  it("medido: sumas prefijas y búsqueda binaria con altos variables", () => {
    const l = measuredLayout([10, 50, 20, 100, 30]);
    expect(l.total).toBe(210);
    expect([0, 1, 2, 3, 4, 5].map(l.offsetOf)).toEqual([0, 10, 60, 80, 180, 210]);
    expect(l.indexAt(0)).toBe(0);
    expect(l.indexAt(9.9)).toBe(0);
    expect(l.indexAt(10)).toBe(1);
    expect(l.indexAt(59)).toBe(1);
    expect(l.indexAt(79)).toBe(2);
    expect(l.indexAt(80)).toBe(3);
    expect(l.indexAt(179)).toBe(3);
    expect(l.indexAt(209)).toBe(4);
    expect(l.indexAt(5000)).toBe(5);
  });

  it("resolveSizes usa el alto medido por clave y el estimado para lo demás", () => {
    const sizes = resolveSizes(["a", "b", "c"], new Map([["b", 90]]), 40);
    expect([...sizes]).toEqual([40, 90, 40]);
  });
});

describe("computeWindow", () => {
  it("con layout uniforme repite el cálculo de alto fijo de la tabla", () => {
    const old = (total: number, rh: number, scrollTop: number, viewHeight: number, buffer: number) => {
      const start = Math.min(total, Math.max(0, Math.floor(scrollTop / rh) - buffer));
      const end = Math.min(total, start + Math.ceil(viewHeight / rh) + buffer * 2);
      return { start, end, padTop: start * rh, padBottom: (total - end) * rh };
    };
    for (const total of [0, 1, 5, 100, 10_000])
      for (const rh of [20, 46, 33])
        for (const scrollTop of [0, 7, 460, 461, 5000, 459_999, 1e9])
          for (const viewHeight of [0, 100, 600, 601])
            for (const buffer of [0, 3, 6]) {
              const got = computeWindow(uniformLayout(total, rh), {
                scrollTop,
                viewHeight,
                overscan: buffer
              });
              expect(got).toEqual(old(total, rh, scrollTop, viewHeight, buffer));
            }
  });

  it("con altos variables arranca en la fila del scroll y cubre el alto visible", () => {
    // filas de 10, 50, 20, 100, 30, 40, 40, 40
    const l = measuredLayout([10, 50, 20, 100, 30, 40, 40, 40]);
    // scroll 70 cae en la fila 2 (60..80); 100px desde 60 llega a 160, dentro de la fila 3 (80..180)
    expect(computeWindow(l, { scrollTop: 70, viewHeight: 100, overscan: 0 })).toEqual({
      start: 2,
      end: 4,
      padTop: 60,
      padBottom: 330 - 180
    });
    expect(computeWindow(l, { scrollTop: 70, viewHeight: 100, overscan: 1 })).toEqual({
      start: 1,
      end: 5,
      padTop: 10,
      padBottom: 330 - 210
    });
  });

  it("lista vacía: ventana vacía", () => {
    expect(computeWindow(measuredLayout([]), { scrollTop: 0, viewHeight: 300 })).toEqual({
      start: 0,
      end: 0,
      padTop: 0,
      padBottom: 0
    });
  });

  it("nextVirtualScroll devuelve el mismo objeto mientras la ventana no cambie", () => {
    const l = uniformLayout(1000, 40);
    const prev = { scrollTop: 0, viewHeight: 400 };
    expect(nextVirtualScroll(prev, { scrollTop: 10, viewHeight: 400 }, l, 2)).toBe(prev);
    const next = { scrollTop: 400, viewHeight: 400 };
    expect(nextVirtualScroll(prev, next, l, 2)).toBe(next);
  });
});

describe("medición", () => {
  it("sizesFromBoxes: distancia entre bordes superiores, suma de cajas para la última, descarta ceros", () => {
    const sizes = sizesFromBoxes([
      { index: 4, top: 100, height: 30 },
      { index: 5, top: 131, height: 60 },
      { index: 5, top: 191, height: 40 }, // subfila expandida
      { index: 6, top: 232, height: 45 },
      { index: 7, top: 0, height: 0 }
    ]);
    expect([...sizes]).toEqual([
      [4, 31],
      [5, 101],
      [6, 45]
    ]);
  });

  it("mergeMeasured guarda por clave y devuelve el mismo Map si no cambió nada", () => {
    const keys = ["a", "b", "c"];
    const first = mergeMeasured(new Map(), new Map([[1, 80]]), (i) => keys[i]);
    expect([...first]).toEqual([["b", 80]]);
    expect(mergeMeasured(first, new Map([[1, 80.3]]), (i) => keys[i])).toBe(first);
    const second = mergeMeasured(first, new Map([[1, 90]]), (i) => keys[i]);
    expect(second).not.toBe(first);
    expect(second.get("b")).toBe(90);
  });

  it("anchoredScrollTop corrige sólo lo que cambió el relleno de arriba", () => {
    const before = measuredLayout([40, 40, 40, 40, 40]);
    // la fila 0 (no dibujada, en el relleno) pasó a 100; la ventana empieza en la 2: el relleno creció 60
    expect(anchoredScrollTop(before, measuredLayout([100, 40, 40, 40, 40]), 90, 2)).toBe(150);
    // la fila 3 (dibujada: el DOM ya tenía su alto real) cambió: el relleno no se movió
    expect(anchoredScrollTop(before, measuredLayout([40, 40, 40, 90, 40]), 90, 2)).toBe(90);
    expect(anchoredScrollTop(before, measuredLayout([100, 40, 40, 40, 40]), 0, 2)).toBe(0);
  });
});

describe("scrollTopToReveal", () => {
  const l = measuredLayout([40, 40, 200, 40, 40, 40, 40, 40]);
  const view = { scrollTop: 0, viewHeight: 120 };

  it("auto: null si ya se ve, lo justo si está abajo o arriba", () => {
    expect(scrollTopToReveal(l, 1, view)).toBeNull();
    expect(scrollTopToReveal(l, 3, view)).toBe(320 - 120);
    expect(scrollTopToReveal(l, 0, { scrollTop: 100, viewHeight: 120 })).toBe(0);
  });

  it("start / end / center, acotado al rango scrolleable", () => {
    expect(scrollTopToReveal(l, 3, view, "start")).toBe(280);
    expect(scrollTopToReveal(l, 7, view, "start")).toBe(l.total - 120);
    expect(scrollTopToReveal(l, 3, view, "end")).toBe(200);
    expect(scrollTopToReveal(l, 3, view, "center")).toBe(280 - 40);
  });

  it("índice fuera de rango: null", () => {
    expect(scrollTopToReveal(l, -1, view)).toBeNull();
    expect(scrollTopToReveal(l, 8, view)).toBeNull();
  });
});
