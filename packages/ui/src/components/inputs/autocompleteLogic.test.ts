import { describe, expect, it } from "vitest";
import {
  clampActiveIndex,
  createRequestTracker,
  defaultGetLabel,
  filterOptions,
  highlightParts,
  isLatestRequest,
  menuPositionFrom,
  moveActiveIndex,
  normalizeText,
  placeAutocompleteMenu,
  shouldOpen
} from "./autocompleteLogic";

const label = (s: string) => s;
const CARRERAS = ["Arquitectura", "Medicina", "Ingeniería en Informática", "Derecho", "Contador Público"];

describe("normalizeText", () => {
  it("lowercases and strips diacritics", () => {
    expect(normalizeText("Ingeniería")).toBe("ingenieria");
    expect(normalizeText("ÑANDÚ")).toBe("nandu");
  });
});

describe("filterOptions", () => {
  it("returns everything (capped) for an empty or blank query", () => {
    expect(filterOptions(CARRERAS, "", label)).toEqual(CARRERAS);
    expect(filterOptions(CARRERAS, "   ", label, 2)).toEqual(["Arquitectura", "Medicina"]);
  });
  it("matches case- and diacritic-insensitively", () => {
    expect(filterOptions(CARRERAS, "INGENIERIA", label)).toEqual(["Ingeniería en Informática"]);
  });
  it("ranks prefix matches before inner matches, keeping order otherwise", () => {
    const opts = ["Salto", "Montevideo", "Maldonado", "Colonia"];
    expect(filterOptions(opts, "mo", label)).toEqual(["Montevideo"]);
    expect(filterOptions(opts, "o", label)).toEqual(["Salto", "Montevideo", "Maldonado", "Colonia"]);
    expect(filterOptions(["Banana", "Ana", "Anís"], "an", label)).toEqual(["Ana", "Anís", "Banana"]);
  });
  it("returns nothing when no label matches", () => {
    expect(filterOptions(CARRERAS, "zzz", label)).toEqual([]);
  });
  it("works with object options through getLabel", () => {
    const opts = [{ name: "Uno" }, { name: "Dos" }];
    expect(filterOptions(opts, "do", (o) => o.name)).toEqual([{ name: "Dos" }]);
  });
  it("treats a non-positive limit as unlimited", () => {
    expect(filterOptions(CARRERAS, "", label, 0)).toHaveLength(5);
  });
});

describe("moveActiveIndex", () => {
  it("wraps forward and backward", () => {
    expect(moveActiveIndex(2, 3, 1)).toBe(0);
    expect(moveActiveIndex(0, 3, -1)).toBe(2);
    expect(moveActiveIndex(0, 3, 1)).toBe(1);
    expect(moveActiveIndex(2, 3, -1)).toBe(1);
  });
  it("starts at the edges from no selection", () => {
    expect(moveActiveIndex(-1, 4, 1)).toBe(0);
    expect(moveActiveIndex(-1, 4, -1)).toBe(3);
  });
  it("recovers from an out-of-range index", () => {
    expect(moveActiveIndex(9, 3, 1)).toBe(0);
    expect(moveActiveIndex(9, 3, -1)).toBe(2);
  });
  it("returns -1 for an empty list", () => {
    expect(moveActiveIndex(0, 0, 1)).toBe(-1);
    expect(moveActiveIndex(-1, 0, -1)).toBe(-1);
  });
});

describe("clampActiveIndex", () => {
  it("is -1 for an empty list", () => {
    expect(clampActiveIndex(3, 0)).toBe(-1);
  });
  it("keeps valid indexes and clamps those past the end", () => {
    expect(clampActiveIndex(1, 4)).toBe(1);
    expect(clampActiveIndex(7, 4)).toBe(3);
  });
  it("keeps 'no selection'", () => {
    expect(clampActiveIndex(-1, 4)).toBe(-1);
  });
});

describe("shouldOpen", () => {
  it("opens when focused, not dismissed and long enough", () => {
    expect(shouldOpen({ focused: true, dismissed: false, query: "" })).toBe(true);
    expect(shouldOpen({ focused: true, dismissed: false, query: "ab", minChars: 2 })).toBe(true);
  });
  it("stays closed without focus or after dismissal", () => {
    expect(shouldOpen({ focused: false, dismissed: false, query: "abc" })).toBe(false);
    expect(shouldOpen({ focused: true, dismissed: true, query: "abc" })).toBe(false);
  });
  it("respects minChars on the trimmed query", () => {
    expect(shouldOpen({ focused: true, dismissed: false, query: "a ", minChars: 2 })).toBe(false);
  });
});

describe("highlightParts", () => {
  it("splits around the first match preserving original text", () => {
    expect(highlightParts("Ingeniería en Informática", "genier")).toEqual([
      { text: "In", match: false },
      { text: "genier", match: true },
      { text: "ía en Informática", match: false }
    ]);
  });
  it("matches diacritic-insensitively and keeps the accented text", () => {
    expect(highlightParts("Informática", "informatica")).toEqual([{ text: "Informática", match: true }]);
  });
  it("returns the whole label when there is no query or no match", () => {
    expect(highlightParts("Derecho", "")).toEqual([{ text: "Derecho", match: false }]);
    expect(highlightParts("Derecho", "xyz")).toEqual([{ text: "Derecho", match: false }]);
  });
  it("handles an empty label", () => {
    expect(highlightParts("", "a")).toEqual([{ text: "", match: false }]);
  });
});

describe("stale response guard", () => {
  it("compares request ids", () => {
    expect(isLatestRequest(3, 3)).toBe(true);
    expect(isLatestRequest(2, 3)).toBe(false);
  });
  it("only the latest request stays current", () => {
    const tracker = createRequestTracker();
    const a = tracker.next();
    expect(tracker.isCurrent(a)).toBe(true);
    const b = tracker.next();
    expect(tracker.isCurrent(a)).toBe(false);
    expect(tracker.isCurrent(b)).toBe(true);
  });
  it("cancel invalidates in-flight requests", () => {
    const tracker = createRequestTracker();
    const a = tracker.next();
    tracker.cancel();
    expect(tracker.isCurrent(a)).toBe(false);
  });
  it("discards an out-of-order response", async () => {
    const tracker = createRequestTracker();
    const applied: string[] = [];
    const run = (query: string, delay: number) => {
      const id = tracker.next();
      return new Promise<void>((resolve) =>
        setTimeout(() => {
          if (tracker.isCurrent(id)) applied.push(query);
          resolve();
        }, delay)
      );
    };
    await Promise.all([run("ar", 20), run("arq", 5)]);
    expect(applied).toEqual(["arq"]);
  });
});

describe("defaultGetLabel", () => {
  it("handles strings, {label} objects and falls back to String()", () => {
    expect(defaultGetLabel("a")).toBe("a");
    expect(defaultGetLabel({ label: "b" })).toBe("b");
    expect(defaultGetLabel(5)).toBe("5");
  });
});

describe("menuPositionFrom", () => {
  it("anchors under the input using viewport coordinates", () => {
    expect(menuPositionFrom({ left: 40, bottom: 120, width: 300 })).toEqual({
      top: 120,
      left: 40,
      width: 300
    });
  });

  it("adds the vertical gap", () => {
    expect(menuPositionFrom({ left: 10, bottom: 100, width: 200 }, 6)).toEqual({
      top: 106,
      left: 10,
      width: 200
    });
  });

  it("keeps a zero-width input at zero width", () => {
    expect(menuPositionFrom({ left: 5, bottom: 50, width: 0 })).toEqual({ top: 50, left: 5, width: 0 });
  });

  it("clamps negative or non-finite widths to zero and keeps negative offsets", () => {
    expect(menuPositionFrom({ left: -20, bottom: -4, width: -10 }).width).toBe(0);
    expect(menuPositionFrom({ left: 0, bottom: 0, width: Number.NaN }).width).toBe(0);
    expect(menuPositionFrom({ left: -20, bottom: -4, width: 10 })).toEqual({ top: -4, left: -20, width: 10 });
  });
});

describe("placeAutocompleteMenu (flip intencional)", () => {
  const rect = { top: 700, bottom: 730, left: 40, width: 300 };
  it("abajo cuando entra", () => {
    expect(placeAutocompleteMenu({ ...rect, top: 100, bottom: 130 }, 200, 800, 6)).toEqual({
      top: 136,
      left: 40,
      width: 300,
      side: "bottom"
    });
  });
  it("sin lugar abajo y más lugar arriba: abre hacia arriba", () => {
    expect(placeAutocompleteMenu(rect, 200, 800, 6)).toEqual({ top: 494, left: 40, width: 300, side: "top" });
  });
  it("sin medir (alto 0) no da vuelta", () => {
    expect(placeAutocompleteMenu(rect, 0, 800, 6).side).toBe("bottom");
  });
});
