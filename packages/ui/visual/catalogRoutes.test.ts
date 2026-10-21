import { describe, expect, it } from "vitest";
import { CATALOG } from "../demo/catalog";
import { readCatalogRoutes } from "./catalogRoutes";

describe("readCatalogRoutes", () => {
  it("lee exactamente los grupos y secciones de CATALOG (ninguna queda fuera de la regresión visual)", () => {
    const expected = CATALOG.flatMap((g) => g.sections.map((s) => ({ group: g.id, section: s.id })));
    expect(readCatalogRoutes()).toEqual(expected);
  });
});
