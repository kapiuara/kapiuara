import { beforeEach, describe, expect, it } from "vitest";
import {
  filterAvailableSteps,
  hasSeenTour,
  highlightBox,
  markTourSeen,
  popoverPosition,
  TOUR_STORAGE_KEY,
  tourStorageKey,
  type Rect,
  type TourStep
} from "./tourLogic";

const step = (element: string): TourStep => ({ element, title: element, description: "" });
const rect = (o: Partial<Rect>): Rect => ({
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  width: 0,
  height: 0,
  ...o
});

describe("filterAvailableSteps", () => {
  it("saltea pasos cuyo selector no existe o es inválido", () => {
    const present = new Set([".a", ".c"]);
    const out = filterAvailableSteps([step(".a"), step(".b"), step(".c"), step("!!")], (s) => {
      if (s === "!!") throw new Error("bad selector");
      return present.has(s);
    });
    expect(out.map((s) => s.element)).toEqual([".a", ".c"]);
  });
});

describe("highlightBox", () => {
  it("agrega padding a cada lado", () => {
    expect(highlightBox(rect({ top: 50, left: 40, width: 100, height: 30 }), 6)).toEqual({
      top: 44,
      left: 34,
      width: 112,
      height: 42
    });
  });
});

describe("popoverPosition", () => {
  const vp = { width: 1000, height: 700 };
  it("va debajo del elemento", () => {
    const p = popoverPosition(rect({ top: 100, bottom: 140, left: 200 }), vp);
    expect(p).toEqual({ top: 152, left: 200, width: 300 });
  });
  it("va arriba si abajo no entra", () => {
    const p = popoverPosition(rect({ top: 600, bottom: 640, left: 200 }), vp);
    expect(p.top).toBe(600 - 180 - 12);
  });
  it("clampa a la derecha", () => {
    expect(popoverPosition(rect({ top: 0, bottom: 10, left: 990 }), vp).left).toBe(1000 - 300 - 12);
  });
  it("se achica en pantallas angostas", () => {
    expect(popoverPosition(rect({ top: 0, bottom: 10, left: 0 }), { width: 320, height: 600 }).width).toBe(
      296
    );
  });
  it("sin rect: posición por defecto", () => {
    expect(popoverPosition(null, vp)).toEqual({ top: 24, left: 24, width: 300 });
  });
});

describe("tour visto (storage)", () => {
  beforeEach(() => localStorage.clear());

  it("la clave por defecto es kapiuara:tour-seen", () => {
    expect(TOUR_STORAGE_KEY).toBe("kapiuara:tour-seen");
    markTourSeen();
    expect(localStorage.getItem("kapiuara:tour-seen")).toBe("1");
    expect(hasSeenTour()).toBe(true);
  });

  it("migra v2_tour_seen en la primera lectura", () => {
    localStorage.setItem("v2_tour_seen", "1");
    expect(hasSeenTour()).toBe(true);
    expect(localStorage.getItem("kapiuara:tour-seen")).toBe("1");
    expect(localStorage.getItem("v2_tour_seen")).toBeNull();
  });

  it("tourStorageKey arma la clave de un namespace propio (también migra la legacy)", () => {
    expect(tourStorageKey("tramites")).toBe("tramites:tour-seen");
    expect(hasSeenTour(tourStorageKey("tramites"))).toBe(false);
    localStorage.setItem("v2_tour_seen", "1");
    expect(hasSeenTour(tourStorageKey("tramites"))).toBe(true);
  });

  it("una clave suelta (no namespaced) no toca la legacy", () => {
    localStorage.setItem("v2_tour_seen", "1");
    expect(hasSeenTour("mi_tour")).toBe(false);
    expect(localStorage.getItem("v2_tour_seen")).toBe("1");
  });
});
