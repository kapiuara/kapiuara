import { describe, expect, it } from "vitest";
import {
  isRailSeparator,
  railClasses,
  railItemClasses,
  railShowsTooltip,
  splitRailEntries
} from "./railLogic";

describe("railLogic", () => {
  it("detecta separadores", () => {
    expect(isRailSeparator({ separator: true })).toBe(true);
    expect(isRailSeparator({ id: "a", label: "A", icon: null })).toBe(false);
  });
  it("clases del rail por variante", () => {
    expect(railClasses()).toBe("kapiuara-rail");
    expect(railClasses({ variant: "labeled" })).toBe("kapiuara-rail");
    expect(railClasses({ variant: "compact" })).toBe("kapiuara-rail kapiuara-rail--compact");
  });
  it("clases del ítem", () => {
    expect(railItemClasses()).toBe("kapiuara-rail__item");
    expect(railItemClasses({ active: true, link: true })).toBe(
      "kapiuara-rail__item kapiuara-rail__item--on kapiuara-rail__item--link"
    );
  });
  it("tooltip sólo en compact", () => {
    expect(railShowsTooltip()).toBe(false);
    expect(railShowsTooltip("labeled")).toBe(false);
    expect(railShowsTooltip("compact")).toBe(true);
  });
  it("splitRailEntries reparte por `pinned` y conserva el orden de cada zona", () => {
    const home = { id: "home", label: "Inicio", icon: null, pinned: "start" as const };
    const a = { id: "a", label: "A", icon: null };
    const sep = { separator: true as const };
    const b = { id: "b", label: "B", icon: null };
    const cfg = { id: "cfg", label: "Config", icon: null, pinned: "end" as const };
    const help = { id: "help", label: "Ayuda", icon: null, pinned: "end" as const };
    expect(splitRailEntries([a, cfg, home, sep, b, help])).toEqual({
      start: [home],
      scroll: [a, sep, b],
      end: [cfg, help]
    });
    expect(splitRailEntries([a, b])).toEqual({ start: [], scroll: [a, b], end: [] });
  });
});
