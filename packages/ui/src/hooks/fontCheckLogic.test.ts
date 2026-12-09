import { describe, expect, it } from "vitest";
import {
  familiesToCheck,
  fontWarningMessage,
  missingFontFamilies,
  parseFontFamilyList
} from "./fontCheckLogic";

describe("parseFontFamilyList", () => {
  it("separa por comas, saca comillas y espacios", () => {
    expect(parseFontFamilyList(`"Roboto Variable", 'Roboto' , system-ui, sans-serif`)).toEqual([
      "Roboto Variable",
      "Roboto",
      "system-ui",
      "sans-serif"
    ]);
  });

  it("una coma dentro de comillas es parte del nombre", () => {
    expect(parseFontFamilyList(`"Rare, Font", serif`)).toEqual(["Rare, Font", "serif"]);
  });

  it("vacío o sólo espacios da lista vacía", () => {
    expect(parseFontFamilyList("")).toEqual([]);
    expect(parseFontFamilyList("   ")).toEqual([]);
  });
});

describe("familiesToCheck", () => {
  it("toma las familias con nombre que van ANTES de la primera genérica", () => {
    expect(familiesToCheck(`"Public Sans", system-ui, "Segoe UI", sans-serif`)).toEqual(["Public Sans"]);
  });

  it("una pila que arranca con una genérica no se chequea (la del sistema)", () => {
    expect(familiesToCheck(`system-ui, -apple-system, "Segoe UI", sans-serif`)).toEqual([]);
  });

  it("las genéricas no distinguen mayúsculas", () => {
    expect(familiesToCheck(`Sans-Serif`)).toEqual([]);
    expect(familiesToCheck(`"Inter", UI-SANS-SERIF`)).toEqual(["Inter"]);
  });
});

describe("missingFontFamilies", () => {
  const solo =
    (...ok: string[]) =>
    (family: string) =>
      ok.includes(family);

  it("null si alguna familia con nombre está disponible (la segunda de respaldo alcanza)", () => {
    expect(missingFontFamilies(`"Roboto Variable", "Roboto", sans-serif`, solo("Roboto"))).toBeNull();
  });

  it("devuelve las familias cuando ninguna está disponible", () => {
    expect(missingFontFamilies(`"Roboto Variable", "Roboto", sans-serif`, solo())).toEqual([
      "Roboto Variable",
      "Roboto"
    ]);
  });

  it("null si no hay nada que chequear", () => {
    expect(missingFontFamilies("system-ui, sans-serif", solo())).toBeNull();
    expect(missingFontFamilies("", solo())).toBeNull();
  });

  it("un chequeo que tira cuenta como disponible (nunca avisa en falso)", () => {
    expect(
      missingFontFamilies(`"Rara"`, () => {
        throw new SyntaxError("nombre raro");
      })
    ).toBeNull();
  });
});

describe("fontWarningMessage", () => {
  it("nombra el token y las familias, y dice cómo cargarlas", () => {
    const msg = fontWarningMessage("--kapi-font-heading", ["Bricolage Grotesque"]);
    expect(msg).toContain("--kapi-font-heading");
    expect(msg).toContain('"Bricolage Grotesque"');
    expect(msg).toContain("@font-face");
    expect(msg).toContain("sólo en desarrollo");
  });

  it("para la fuente por defecto de la librería, apunta a @kapiuara/ui/fonts.css", () => {
    const msg = fontWarningMessage("--kapi-font", ["Roboto Variable", "Roboto"]);
    expect(msg).toContain("@kapiuara/ui/fonts.css");
  });
});
