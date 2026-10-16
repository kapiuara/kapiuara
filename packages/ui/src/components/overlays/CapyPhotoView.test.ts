import { describe, expect, it } from "vitest";
import {
  PHOTO_CLOSE_FALLBACK_MS,
  photoCloseFallbackDelay,
  photoFlyStyle,
  photoViewReducer,
  type CapyPhotoViewEvent,
  type CapyPhotoViewState
} from "./CapyPhotoView";

describe("photoViewReducer", () => {
  it("recorre closed → opening → open → closing → closed", () => {
    let s: CapyPhotoViewState = "closed";
    for (const [ev, next] of [
      ["open", "opening"],
      ["ready", "open"],
      ["close", "closing"],
      ["end", "closed"]
    ] as [CapyPhotoViewEvent, CapyPhotoViewState][]) {
      s = photoViewReducer(s, ev);
      expect(s).toBe(next);
    }
  });
  it("permite cerrar mientras abre", () => {
    expect(photoViewReducer("opening", "close")).toBe("closing");
  });
  it("ignora eventos inválidos para el estado", () => {
    expect(photoViewReducer("open", "open")).toBe("open");
    expect(photoViewReducer("closed", "end")).toBe("closed");
    expect(photoViewReducer("open", "end")).toBe("open");
    expect(photoViewReducer("closing", "ready")).toBe("closing");
    expect(photoViewReducer("closed", "close")).toBe("closed");
  });
  it("el fallback de timeout (end) completa el cierre aunque transitionend no dispare", () => {
    expect(photoViewReducer(photoViewReducer("open", "close"), "end")).toBe("closed");
  });
});

describe("photoCloseFallbackDelay", () => {
  it("es inmediato con movimiento reducido", () => {
    expect(photoCloseFallbackDelay(true)).toBe(0);
  });
  it("supera la duración de la transición (.36s) en el caso normal", () => {
    expect(photoCloseFallbackDelay(false)).toBe(PHOTO_CLOSE_FALLBACK_MS);
    expect(PHOTO_CLOSE_FALLBACK_MS).toBeGreaterThan(360);
  });
});

describe("photoFlyStyle", () => {
  const rect = { top: 10, left: 20, width: 40, height: 40 };
  it("abierto: centrado a 280 en viewport grande", () => {
    expect(photoFlyStyle("open", rect, { width: 1000, height: 800 })).toEqual({
      top: 260,
      left: 360,
      width: 280,
      height: 280,
      borderRadius: 24,
      fontSize: 92
    });
  });
  it("abierto: se achica en viewport chico", () => {
    const s = photoFlyStyle("open", rect, { width: 200, height: 800 });
    expect(s.width).toBe(168);
    expect(s.left).toBe(16);
  });
  it("cerrado/abriendo/cerrando: geometría del thumbnail", () => {
    for (const st of ["opening", "closing"] as const) {
      expect(photoFlyStyle(st, rect, { width: 1000, height: 800 })).toMatchObject({
        top: 10,
        left: 20,
        width: 40,
        height: 40,
        borderRadius: 999
      });
    }
  });
  it("sin rect devuelve vacío", () => {
    expect(photoFlyStyle("opening", null, { width: 1000, height: 800 })).toEqual({});
  });
});
