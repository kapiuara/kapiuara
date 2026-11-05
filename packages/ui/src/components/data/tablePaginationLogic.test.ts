import { describe, expect, it } from "vitest";
import { clientPage, isClientPagination } from "./tablePaginationLogic";

const ROWS = [1, 2, 3, 4, 5, 6, 7];

describe("clientPage", () => {
  it("corta la página pedida (desde 1) con su info", () => {
    const { rows, info } = clientPage(ROWS, 2, 3);
    expect(rows).toEqual([4, 5, 6]);
    expect(info).toEqual({ totalPages: 3, from: 4, to: 6, canPrev: true, canNext: true, page: 2 });
  });

  it("la última página trae las que quedan", () => {
    expect(clientPage(ROWS, 3, 3).rows).toEqual([7]);
  });

  it("acota la página cuando las filas se achican (página fuera de rango → la última)", () => {
    const { rows, info } = clientPage([1, 2, 3, 4], 5, 3);
    expect(info.page).toBe(2);
    expect(rows).toEqual([4]);
  });

  it("acota por abajo y tolera pageSize inválido", () => {
    expect(clientPage(ROWS, 0, 3).info.page).toBe(1);
    expect(clientPage(ROWS, 1, 0).rows).toEqual([1]);
  });

  it("sin filas: página 1 vacía", () => {
    const { rows, info } = clientPage([], 4, 10);
    expect(rows).toEqual([]);
    expect(info).toMatchObject({ page: 1, from: 0, to: 0, totalPages: 1 });
  });
});

describe("isClientPagination", () => {
  it("distingue el modo cliente del de servidor", () => {
    expect(isClientPagination({ mode: "client" })).toBe(true);
    expect(isClientPagination({ page: 1, pageSize: 10, total: 0, onPageChange: () => {} })).toBe(false);
    expect(isClientPagination(undefined)).toBe(false);
  });
});
