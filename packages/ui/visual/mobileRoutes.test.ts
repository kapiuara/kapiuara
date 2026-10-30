import { describe, expect, it } from "vitest";
import { readCatalogRoutes } from "./catalogRoutes";
import { MOBILE_ROUTES, MOBILE_VIEWPORT } from "./mobileRoutes";

/*
 * El subconjunto del gate de celular es una lista a mano (ver `mobileRoutes.ts`: es una decisión
 * de costo de CI). Una lista a mano al lado de una fuente que se mantiene sola sólo puede mentir,
 * así que esto la ata al catálogo: si una ruta se renombra o desaparece, el gate dejaría de mirar
 * esa pantalla EN SILENCIO —Playwright no falla por un `page.goto` a un hash que no existe, el
 * demo simplemente muestra otra cosa— y acá se pone en rojo nombrando la ruta.
 */

describe("MOBILE_ROUTES", () => {
  const catalogo = readCatalogRoutes().map((r) => `${r.group}/${r.section}`);

  it("cada ruta del gate de celular existe en el catálogo", () => {
    for (const r of MOBILE_ROUTES) expect(catalogo).toContain(`${r.group}/${r.section}`);
  });

  it("no repite rutas (una captura taparía a la otra)", () => {
    const nombres = MOBILE_ROUTES.map((r) => `${r.group}/${r.section}`);
    expect(new Set(nombres).size).toBe(nombres.length);
  });

  it("cubre todas las pantallas de ejemplo: son las composiciones realistas", () => {
    const pantallas = readCatalogRoutes()
      .filter((r) => r.group === "pantallas")
      .map((r) => r.section);
    const cubiertas = MOBILE_ROUTES.filter((r) => r.group === "pantallas").map((r) => r.section);
    // Una pantalla nueva del demo entra al gate a mano, y este test es el que lo recuerda.
    expect([...cubiertas].sort()).toEqual([...pantallas].sort());
  });

  it("el viewport es de celular, no de tablet ni de escritorio", () => {
    expect(MOBILE_VIEWPORT.width).toBeLessThanOrEqual(430);
    // El rail pasa a barra inferior con `(max-width: 768px)`: por encima, el gate no probaría nada.
    expect(MOBILE_VIEWPORT.width).toBeLessThan(768);
  });
});
