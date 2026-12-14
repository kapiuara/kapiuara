import { describe, expect, it } from "vitest";
import { filterGroups, foldSearchText, searchTextOf } from "./groupSearchLogic";

const GROUPS = [
  { id: "general", items: ["Resumen", "Datos del alumno"] },
  { id: "cursada", items: ["Inscripciones", "Calendario académico"] },
  { id: "resultados", items: ["Historial académico", "Actas"] }
];

describe("foldSearchText", () => {
  it("drops accents and case", () => {
    expect(foldSearchText("  ACADÉMICO ")).toBe("academico");
  });
});

describe("filterGroups", () => {
  it("keeps the same groups with an empty or blank query", () => {
    expect(filterGroups(GROUPS, "", (s) => s)).toBe(GROUPS);
    expect(filterGroups(GROUPS, "   ", (s) => s)).toBe(GROUPS);
  });

  it("matches across groups ignoring accents and case, and drops groups without matches", () => {
    const out = filterGroups(GROUPS, "ACADEMICO", (s) => s);
    expect(out.map((g) => [g.id, g.items])).toEqual([
      ["cursada", ["Calendario académico"]],
      ["resultados", ["Historial académico"]]
    ]);
  });

  it("returns no groups when nothing matches", () => {
    expect(filterGroups(GROUPS, "zzz", (s) => s)).toEqual([]);
  });
});

describe("searchTextOf", () => {
  it("uses a text label and falls back for a node", () => {
    expect(searchTextOf("Actas")).toBe("Actas");
    expect(searchTextOf(3)).toBe("3");
    expect(searchTextOf({}, "fallback")).toBe("fallback");
  });
});
