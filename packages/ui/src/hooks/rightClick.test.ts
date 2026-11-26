import { describe, expect, it } from "vitest";
import {
  POINT_MENU_PLACEMENT,
  exceedsDragThreshold,
  isDoubleRightClick,
  findScrollableAncestor,
  isInteractiveTarget,
  scrollableAxes,
  shouldInterceptContextMenu
} from "./rightClick";
import { placePopover } from "../components/overlays/popoverLogic";

const clampMenuPosition = (
  x: number,
  y: number,
  size: { width: number; height: number },
  viewport: { width: number; height: number },
  margin = 8
): { left: number; top: number } => {
  const { left, top } = placePopover({ x, y }, size, viewport, { ...POINT_MENU_PLACEMENT, margin });
  return { left, top };
};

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

/** jsdom no tiene layout: las medidas de scroll se fijan a mano en el elemento. */
const box = (overflow: string, { w, h }: { w: boolean; h: boolean }) => {
  const el = document.createElement("div");
  // Va PEGADO al documento a propósito: desde jsdom 31, `getComputedStyle` de un elemento suelto
  // devuelve "" en vez del valor inline, y `scrollableAxes` lee el computado. Sin esto los tres
  // casos con desborde daban {x:false,y:false} y parecía una regresión de la librería.
  document.body.appendChild(el);
  // jsdom no expande el shorthand `overflow` a `overflow-x/y`: se escriben los dos.
  el.style.overflowX = overflow;
  el.style.overflowY = overflow;
  Object.defineProperty(el, "clientWidth", { configurable: true, value: 100 });
  Object.defineProperty(el, "clientHeight", { configurable: true, value: 100 });
  Object.defineProperty(el, "scrollWidth", { configurable: true, value: w ? 300 : 100 });
  Object.defineProperty(el, "scrollHeight", { configurable: true, value: h ? 300 : 100 });
  return el;
};

describe("scrollableAxes", () => {
  it("sólo Y: overflow-x hidden con desborde horizontal NO cuenta como eje de scroll", () => {
    const el = box("auto", { w: true, h: true });
    el.style.overflowX = "hidden";
    expect(scrollableAxes(el)).toEqual({ x: false, y: true });
  });

  it("sólo X", () => {
    const el = box("auto", { w: true, h: true });
    el.style.overflowY = "hidden";
    expect(scrollableAxes(el)).toEqual({ x: true, y: false });
  });

  it("los dos ejes", () => {
    expect(scrollableAxes(box("auto", { w: true, h: true }))).toEqual({ x: true, y: true });
    expect(scrollableAxes(box("scroll", { w: true, h: true }))).toEqual({ x: true, y: true });
  });

  it("ninguno: sin desborde, o con overflow que no scrollea", () => {
    expect(scrollableAxes(box("auto", { w: false, h: false }))).toEqual({ x: false, y: false });
    expect(scrollableAxes(box("hidden", { w: true, h: true }))).toEqual({ x: false, y: false });
    expect(scrollableAxes(box("visible", { w: true, h: true }))).toEqual({ x: false, y: false });
  });
});

describe("findScrollableAncestor", () => {
  it("sube hasta el primer ancestro que scrollea en algún eje", () => {
    const outer = box("auto", { w: false, h: true });
    const inner = box("hidden", { w: true, h: true });
    outer.appendChild(inner);
    document.body.appendChild(outer);
    expect(findScrollableAncestor(inner)).toBe(outer);
    outer.remove();
  });
});
