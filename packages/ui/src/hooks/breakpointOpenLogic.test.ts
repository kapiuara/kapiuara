import { describe, expect, it } from "vitest";
import { openOnZoneCross, shellZone } from "./breakpointOpenLogic";

describe("shellZone", () => {
  it("móvil gana sobre angosto: abajo de 768 las dos media queries dan true", () => {
    // `(max-width: 768px)` y `(max-width: 1024px)` matchean las dos a 390px. Si el orden fuera
    // al revés, un celular entraría en la franja de escritorio angosto y el panel quedaría como
    // riel en vez de drawer.
    expect(shellZone(true, true)).toBe("mobile");
  });
  it("angosto es el escritorio que no llega a 1024", () => {
    expect(shellZone(false, true)).toBe("narrow");
  });
  it("ancho es el resto", () => {
    expect(shellZone(false, false)).toBe("wide");
  });
});

describe("openOnZoneCross", () => {
  it("sin cruce no cambia nada, ni siquiera para forzar el plegado", () => {
    // Importa: en `narrow` el usuario puede abrir el panel a mano, y esto es lo que evita que se
    // lo volvamos a cerrar en el render siguiente.
    expect(openOnZoneCross("narrow", "narrow", true)).toBeNull();
    expect(openOnZoneCross("wide", "wide", false)).toBeNull();
    expect(openOnZoneCross("mobile", "mobile", true)).toBeNull();
  });
  it("al entrar a móvil cierra el drawer, venga de donde venga", () => {
    expect(openOnZoneCross("wide", "mobile", true)).toBe(false);
    expect(openOnZoneCross("narrow", "mobile", true)).toBe(false);
  });
  it("al entrar a angosto pliega el panel a su riel", () => {
    expect(openOnZoneCross("wide", "narrow", true)).toBe(false);
    expect(openOnZoneCross("mobile", "narrow", true)).toBe(false);
  });
  it("al llegar a ancho restaura lo que el usuario tenía donde había lugar", () => {
    expect(openOnZoneCross("narrow", "wide", true)).toBe(true);
    expect(openOnZoneCross("narrow", "wide", false)).toBe(false);
    expect(openOnZoneCross("mobile", "wide", true)).toBe(true);
  });
});
