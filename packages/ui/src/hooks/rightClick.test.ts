import { describe, expect, it } from "vitest";
import {
  clampMenuPosition,
  exceedsDragThreshold,
  isDoubleRightClick,
  isInteractiveTarget,
  shouldInterceptContextMenu
} from "./rightClick";

describe("exceedsDragThreshold", () => {
  it("no considera drag un movimiento chico", () => {
    expect(exceedsDragThreshold(2, 2)).toBe(false);
  });
  it("considera drag al superar 4px acumulados", () => {
    expect(exceedsDragThreshold(3, -2)).toBe(true);
  });
});

describe("isDoubleRightClick", () => {
  it("requiere un click previo", () => {
    expect(isDoubleRightClick(1000, 0)).toBe(false);
  });
  it("detecta dos clicks dentro de la ventana", () => {
    expect(isDoubleRightClick(1300, 1000)).toBe(true);
    expect(isDoubleRightClick(1500, 1000)).toBe(false);
  });
});

describe("clampMenuPosition", () => {
  const size = { width: 210, height: 100 };
  const viewport = { width: 800, height: 600 };
  it("deja la posición si entra", () => {
    expect(clampMenuPosition(100, 100, size, viewport)).toEqual({ left: 100, top: 100 });
  });
  it("lo mantiene dentro del viewport en los bordes", () => {
    expect(clampMenuPosition(790, 590, size, viewport)).toEqual({ left: 582, top: 492 });
    expect(clampMenuPosition(-5, -5, size, viewport)).toEqual({ left: 8, top: 8 });
  });
});

describe("isInteractiveTarget", () => {
  it("true dentro de un botón, false en un div suelto", () => {
    const btn = document.createElement("button");
    const span = document.createElement("span");
    btn.appendChild(span);
    expect(isInteractiveTarget(span)).toBe(true);
    expect(isInteractiveTarget(document.createElement("div"))).toBe(false);
    expect(isInteractiveTarget(null)).toBe(false);
  });
});

describe("shouldInterceptContextMenu", () => {
  it("intercepta el click derecho del mouse", () => {
    expect(shouldInterceptContextMenu("mouse", "mouse")).toBe(true);
    expect(shouldInterceptContextMenu(undefined, null)).toBe(true);
  });
  it("respeta el long-press táctil (menú nativo de Android) según el evento", () => {
    expect(shouldInterceptContextMenu("touch", "mouse")).toBe(false);
  });
  it("respeta el long-press táctil según el último pointerdown si el evento no trae pointerType", () => {
    expect(shouldInterceptContextMenu(undefined, "touch")).toBe(false);
    expect(shouldInterceptContextMenu("", "touch")).toBe(false);
  });
  it("el pointerType del evento manda sobre el último registrado", () => {
    expect(shouldInterceptContextMenu("mouse", "touch")).toBe(true);
  });
});
