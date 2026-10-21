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
});
