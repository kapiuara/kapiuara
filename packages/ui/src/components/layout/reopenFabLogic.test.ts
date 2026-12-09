import { describe, expect, it } from "vitest";
import { nextReopenHidden, REOPEN_SCROLL_THRESHOLD, scrollPosition } from "./reopenFabLogic";

const medio = { top: 400, delta: 0, atEnd: false };

describe("nextReopenHidden: el flotante de reabrir se esconde al bajar y vuelve al subir", () => {
  it("bajando más que el umbral se esconde", () => {
    expect(nextReopenHidden(false, { ...medio, delta: REOPEN_SCROLL_THRESHOLD + 1 })).toBe(true);
  });

  it("subiendo más que el umbral vuelve", () => {
    expect(nextReopenHidden(true, { ...medio, delta: -(REOPEN_SCROLL_THRESHOLD + 1) })).toBe(false);
  });

  it("un movimiento menor que el umbral no cambia nada (temblor del dedo, rebote)", () => {
    expect(nextReopenHidden(false, { ...medio, delta: REOPEN_SCROLL_THRESHOLD })).toBe(false);
    expect(nextReopenHidden(true, { ...medio, delta: -REOPEN_SCROLL_THRESHOLD })).toBe(true);
  });

  it("arriba del todo se ve siempre", () => {
    expect(nextReopenHidden(true, { top: 0, delta: 50, atEnd: false })).toBe(false);
  });

  it("al final se ve siempre: ahí el contenido ya le reservó su lugar", () => {
    expect(nextReopenHidden(true, { top: 900, delta: 50, atEnd: true })).toBe(false);
  });
});

describe("scrollPosition: lee el contenedor que de verdad scrollea", () => {
  const el = (scrollTop: number, scrollHeight: number, clientHeight: number) => ({
    scrollTop,
    scrollHeight,
    clientHeight
  });

  it("elige el que tiene recorrido, no el documento quieto", () => {
    expect(scrollPosition([el(0, 844, 844), el(300, 2000, 700)])).toEqual({ top: 300, atEnd: false });
  });

  it("marca el final con un margen de 2px (redondeo de subpíxeles)", () => {
    expect(scrollPosition([el(1299, 2000, 700)])).toEqual({ top: 1299, atEnd: true });
  });

  it("sin nada que scrollee no hay final: el flotante queda visible", () => {
    expect(scrollPosition([el(0, 844, 844)])).toEqual({ top: 0, atEnd: false });
    expect(scrollPosition([])).toEqual({ top: 0, atEnd: false });
  });
});
