import { describe, expect, it } from "vitest";
import { pageItems } from "./paginationPagesLogic";

const tira = (page: number, totalPages: number, siblings = 1, boundaries = 1) =>
  pageItems({ page, totalPages, siblings, boundaries });

describe("pageItems", () => {
  it("sin páginas no dibuja nada", () => {
    expect(tira(1, 0)).toEqual([]);
  });

  it("con pocas páginas las muestra todas, sin saltos", () => {
    expect(tira(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(tira(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("al principio corta sólo a la derecha", () => {
    expect(tira(1, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
  });

  it("al final corta sólo a la izquierda", () => {
    expect(tira(20, 20)).toEqual([1, "gap", 16, 17, 18, 19, 20]);
  });

  it("en el medio corta de los dos lados", () => {
    expect(tira(10, 20)).toEqual([1, "gap", 9, 10, 11, "gap", 20]);
  });

  it("nunca esconde UNA sola página detrás de un salto", () => {
    // Con la actual en 4 el hueco sería sólo la 2: va el número, que ocupa lo mismo y se clickea.
    expect(tira(4, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
    // Con la actual en 5 el salto ya esconde DOS (la 2 y la 3), y ahí sí vale la pena.
    expect(tira(5, 20)).toEqual([1, "gap", 4, 5, 6, "gap", 20]);
  });

  it("acota una página fuera de rango en vez de romper", () => {
    expect(tira(99, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(tira(0, 20)).toEqual(tira(1, 20));
  });

  it("respeta siblings y boundaries", () => {
    expect(tira(10, 20, 0, 1)).toEqual([1, "gap", 10, "gap", 20]);
    expect(tira(10, 20, 1, 2)).toEqual([1, 2, "gap", 9, 10, 11, "gap", 19, 20]);
  });
});
