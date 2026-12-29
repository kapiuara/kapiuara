import { describe, expect, it } from "vitest";
import { searchNav } from "./navSearchLogic";

type Node = { id: string; label: string; keywords?: string[]; children?: Node[] };
const TREE: Node[] = [
  { id: "home", label: "Inicio" },
  {
    id: "data",
    label: "Datos",
    children: [
      {
        id: "tables",
        label: "Tablas",
        children: [
          { id: "filters", label: "Buscador y filtros" },
          { id: "bulk", label: "Acciones masivas", keywords: ["KapiBulkBar"] }
        ]
      },
      { id: "calendar", label: "Calendario" }
    ]
  },
  { id: "forms", label: "Formularios", children: [{ id: "date", label: "Fecha", keywords: ["calendario"] }] }
];
const search = (query: string, railId?: string) =>
  searchNav(TREE, query, railId).map((group) => [group.label, group.items.map((item) => item.id)]);

describe("searchNav", () => {
  it("finds leaves anywhere, ignoring accents and case, with the place they live in", () => {
    expect(search("FÍLTROS")).toEqual([["Datos · Tablas", ["filters"]]]);
    expect(search("inicio")).toEqual([["", ["home"]]]);
  });
  it("reads keywords", () => {
    expect(search("bulkbar")).toEqual([["Datos · Tablas", ["bulk"]]]);
  });
  it("matches words in any order, also against the place", () => {
    expect(search("filtros tabla")).toEqual([["Datos · Tablas", ["filters"]]]);
    expect(search("tablas")).toEqual([["Datos · Tablas", ["filters", "bulk"]]]);
  });
  it("puts the current area first", () => {
    expect(search("calendario", "forms").map(([label]) => label)).toEqual(["Formularios", "Datos"]);
    expect(search("calendario", "data").map(([label]) => label)).toEqual(["Datos", "Formularios"]);
  });
  it("returns nothing for an empty query or no match", () => {
    expect(search("  ")).toEqual([]);
    expect(search("zzz")).toEqual([]);
  });
});
