import { describe, expect, it } from "vitest";
import { searchChipClasses, searchChipName } from "./searchChipLogic";

describe("searchChipName", () => {
  it("deriva el nombre del placeholder, sin su elipsis", () => {
    expect(searchChipName({ placeholder: "Buscar por mesa, materia o fecha…", fallback: "Buscar" })).toBe(
      "Buscar por mesa, materia o fecha"
    );
  });

  it("recorta también los tres puntos y los espacios de más", () => {
    expect(searchChipName({ placeholder: "Buscar por nombre...  ", fallback: "Buscar" })).toBe(
      "Buscar por nombre"
    );
  });

  it("no toca la puntuación interna: sólo la de cierre", () => {
    expect(searchChipName({ placeholder: "Buscar legajo, D.N.I. o CUIT…", fallback: "Buscar" })).toBe(
      "Buscar legajo, D.N.I. o CUIT"
    );
  });

  it("el aria-label del consumidor le gana al placeholder", () => {
    expect(
      searchChipName({
        ariaLabel: "Buscar mesas de examen",
        placeholder: "Buscar por mesa, materia o fecha…",
        fallback: "Buscar"
      })
    ).toBe("Buscar mesas de examen");
  });

  // Un `aria-label=""` o en blanco deja al campo SIN nombre accesible, que es peor que el derivado:
  // un lector de pantalla lo anuncia como «cuadro de búsqueda» y nada más.
  it("un aria-label vacío o en blanco no cuenta: sigue el placeholder", () => {
    expect(searchChipName({ ariaLabel: "", placeholder: "Buscar sedes…", fallback: "Buscar" })).toBe(
      "Buscar sedes"
    );
    expect(searchChipName({ ariaLabel: "   ", placeholder: "Buscar sedes…", fallback: "Buscar" })).toBe(
      "Buscar sedes"
    );
  });

  it("sin placeholder, o si queda vacío al recortarlo, usa el fallback de los labels", () => {
    expect(searchChipName({ fallback: "Buscar" })).toBe("Buscar");
    expect(searchChipName({ placeholder: "", fallback: "Buscar" })).toBe("Buscar");
    expect(searchChipName({ placeholder: "…", fallback: "Buscar" })).toBe("Buscar");
  });
});

describe("searchChipClasses", () => {
  // La caja NO es propia: es la `.kapi-filterchip` del disparador de KapiDropdown. Si alguien la
  // saca, el chip deja de empatar con el dropdown de al lado y nadie se entera mirando el render.
  it("trae la caja del chip de filtro además de la clase propia", () => {
    expect(searchChipClasses()).toBe("kapi-filterchip kapi-searchchip");
  });

  it("deshabilitado suma la clase de estado compartida, y la del consumidor va al final", () => {
    expect(searchChipClasses({ disabled: true, className: "scr__search" })).toBe(
      "kapi-filterchip kapi-searchchip is-disabled scr__search"
    );
  });

  it("no deja huecos cuando el consumidor no pasa clase", () => {
    expect(searchChipClasses({ disabled: false, className: "" })).toBe("kapi-filterchip kapi-searchchip");
  });
});
