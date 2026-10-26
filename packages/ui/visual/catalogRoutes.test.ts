import { describe, expect, it } from "vitest";
import { CATALOG } from "../demo/catalog";
import { READY_TEXT, readCatalogRoutes } from "./catalogRoutes";

describe("readCatalogRoutes", () => {
  it("lee exactamente los grupos y secciones de CATALOG (ninguna queda fuera de la regresión visual)", () => {
    const expected = CATALOG.flatMap((g) => g.sections.map((s) => ({ group: g.id, section: s.id })));
    expect(readCatalogRoutes()).toEqual(expected);
  });

  it("cada clave de READY_TEXT es una ruta del catálogo", () => {
    const routes = readCatalogRoutes().map((r) => `${r.group}/${r.section}`);
    for (const key of Object.keys(READY_TEXT)) expect(routes).toContain(key);
  });

  it("no repite ids de grupo ni de sección dentro de un grupo (una taparía a la otra al fusionar grupos)", () => {
    const groups = CATALOG.map((g) => g.id);
    expect(new Set(groups).size).toBe(groups.length);
    for (const g of CATALOG) {
      const ids = g.sections.map((s) => s.id);
      expect(new Set(ids).size, `ids repetidos en ${g.id}`).toBe(ids.length);
    }
  });
});
