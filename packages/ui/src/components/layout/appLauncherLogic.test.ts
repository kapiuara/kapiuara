import { describe, expect, it } from "vitest";
import { launcherKeyTarget, launcherTabLeaves, launcherTileLabel } from "./appLauncherLogic";

const LABELS = { tile: "{name}", current: "actual", unavailable: "no disponible" };
const none = () => false;

describe("launcherKeyTarget: recorrido de la grilla con teclado", () => {
  it("izquierda y derecha van al anterior y al siguiente, con vuelta", () => {
    expect(launcherKeyTarget("ArrowRight", 0, 7, 3, none)).toBe(1);
    expect(launcherKeyTarget("ArrowLeft", 0, 7, 3, none)).toBe(6);
    expect(launcherKeyTarget("ArrowRight", 6, 7, 3, none)).toBe(0);
  });

  it("arriba y abajo saltan una fila (columns) y no dan la vuelta", () => {
    expect(launcherKeyTarget("ArrowDown", 1, 7, 3, none)).toBe(4);
    expect(launcherKeyTarget("ArrowUp", 4, 7, 3, none)).toBe(1);
    expect(launcherKeyTarget("ArrowUp", 1, 7, 3, none)).toBeNull();
    // Abajo de la última fila incompleta no hay nada: se queda.
    expect(launcherKeyTarget("ArrowDown", 5, 7, 3, none)).toBeNull();
  });

  it("Home y End van al primero y al último elegible", () => {
    const off = (i: number) => i === 0 || i === 6;
    expect(launcherKeyTarget("Home", 3, 7, 3, off)).toBe(1);
    expect(launcherKeyTarget("End", 3, 7, 3, off)).toBe(5);
  });

  it("saltea los apagados: en la fila sigue al próximo, en la columna salta otra fila", () => {
    const off = (i: number) => i === 1 || i === 4;
    expect(launcherKeyTarget("ArrowRight", 0, 7, 3, off)).toBe(2);
    expect(launcherKeyTarget("ArrowDown", 1, 9, 3, off)).toBe(7);
  });

  it("una tecla que no navega devuelve null", () => {
    expect(launcherKeyTarget("a", 0, 7, 3, none)).toBeNull();
    expect(launcherKeyTarget("Enter", 0, 7, 3, none)).toBeNull();
  });

  it("sin elegibles no hay destino", () => {
    expect(launcherKeyTarget("ArrowRight", 0, 3, 3, () => true)).toBeNull();
  });
});

describe("launcherTabLeaves: el Tab que se va de la grilla", () => {
  const off = (i: number) => i === 0 || i === 4;
  it("hacia adelante sale desde el último elegible; hacia atrás, desde el primero", () => {
    expect(launcherTabLeaves(false, 3, 5, off)).toBe(true);
    expect(launcherTabLeaves(false, 1, 5, off)).toBe(false);
    expect(launcherTabLeaves(true, 1, 5, off)).toBe(true);
    expect(launcherTabLeaves(true, 3, 5, off)).toBe(false);
  });
});

describe("launcherTileLabel: nombre accesible del tile", () => {
  it("es el nombre de la app, con el estado entre paréntesis", () => {
    expect(launcherTileLabel("Correo", {}, LABELS)).toBe("Correo");
    expect(launcherTileLabel("Correo", { current: true }, LABELS)).toBe("Correo (actual)");
    expect(launcherTileLabel("Correo", { unavailable: true }, LABELS)).toBe("Correo (no disponible)");
    expect(launcherTileLabel("Correo", { current: true, unavailable: true }, LABELS)).toBe(
      "Correo (actual, no disponible)"
    );
  });
});

describe("launcherTileLabel: plantilla del nombre (`tile`)", () => {
  const VERBO = { ...LABELS, tile: "Ingresar a {name}" };

  it("la plantilla pone el nombre visible donde dice `{name}`", () => {
    expect(launcherTileLabel("Correo", {}, VERBO)).toBe("Ingresar a Correo");
  });

  it("el estado `no disponible` se suma después de la plantilla: el tile se puede elegir igual", () => {
    expect(launcherTileLabel("Correo", { unavailable: true }, VERBO)).toBe(
      "Ingresar a Correo (no disponible)"
    );
  });

  it("la app actual no es una acción: lleva sólo su nombre y el estado, sin la plantilla", () => {
    expect(launcherTileLabel("Portal", { current: true }, VERBO)).toBe("Portal (actual)");
    expect(launcherTileLabel("Portal", { current: true, unavailable: true }, VERBO)).toBe(
      "Portal (actual, no disponible)"
    );
    expect(launcherTileLabel("Portal", { current: true }, { ...LABELS, tile: "Ingresar a" })).toBe(
      "Portal (actual)"
    );
  });

  it("una plantilla sin `{name}` igual contiene el nombre visible (WCAG 2.5.3)", () => {
    expect(launcherTileLabel("Correo", {}, { ...LABELS, tile: "Ingresar a" })).toBe("Ingresar a Correo");
  });
});
