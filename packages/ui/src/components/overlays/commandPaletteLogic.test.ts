import { enabledIndexes, nextEnabledIndex } from "./menuKeyboardLogic";
import { describe, expect, it } from "vitest";
import {
  clampActiveIndex,
  filterGroups,
  flattenNavigable,
  matchesCommand,
  nodeText,
  normalizeText,
  type CommandLike
} from "./commandPaletteLogic";

/** El ex-`moveActiveIndex` es el motor único sobre una lista sin deshabilitados: mismas expectativas. */
const moveActiveIndex = (current: number, count: number, direction: 1 | -1): number =>
  nextEnabledIndex(current, direction === 1 ? "next" : "prev", enabledIndexes(count));

const cmd = (id: string, text: string, extra: Partial<CommandLike> = {}): CommandLike => ({
  id,
  text,
  ...extra
});

const groups = [
  {
    id: "go",
    label: "IR A",
    commands: [cmd("a", "Inicio"), cmd("b", "Mi perfil", { keywords: ["cuenta"] })]
  },
  { id: "mod", commands: [cmd("c", "Alumnos"), cmd("d", "Cursos", { disabled: true })] },
  { id: "inb", commands: [cmd("e", "Bandeja de entrada")] }
];

describe("normalizeText", () => {
  it("lowercases and strips diacritics", () => {
    expect(normalizeText("Ingeniería")).toBe("ingenieria");
  });
});

describe("matchesCommand", () => {
  it("matches everything on empty query", () => {
    expect(matchesCommand(cmd("a", "x"), "  ")).toBe(true);
  });
  it("matches by label, ignoring case and accents", () => {
    expect(matchesCommand(cmd("a", "Bandeja"), "BANDÉ")).toBe(true);
    expect(matchesCommand(cmd("a", "Bandeja"), "bandex")).toBe(false);
  });
  it("matches keywords", () => {
    expect(matchesCommand(cmd("b", "Mi perfil", { keywords: ["cuenta"] }), "cuen")).toBe(true);
  });
  it("requires every term", () => {
    expect(matchesCommand(cmd("e", "Bandeja de entrada"), "band entr")).toBe(true);
    expect(matchesCommand(cmd("e", "Bandeja de entrada"), "band xyz")).toBe(false);
  });
});

describe("nodeText", () => {
  it("extracts text from strings, numbers, arrays and elements", () => {
    expect(nodeText("a")).toBe("a");
    expect(nodeText(["a", 1])).toBe("a1");
    expect(nodeText({ props: { children: ["x", { props: { children: "y" } }] } })).toBe("xy");
    expect(nodeText(null)).toBe("");
  });
});

describe("filterGroups", () => {
  it("returns all groups on empty query", () => {
    expect(filterGroups(groups, "")).toHaveLength(3);
  });
  it("drops groups without matches and keeps group props", () => {
    const out = filterGroups(groups, "perfil");
    expect(out).toHaveLength(1);
    expect(out[0]?.label).toBe("IR A");
    expect(out[0]?.commands.map((c) => c.id)).toEqual(["b"]);
  });
  it("returns empty when nothing matches", () => {
    expect(filterGroups(groups, "zzz")).toEqual([]);
  });
  it("keeps every command of a remote group, and still drops it when it is empty", () => {
    const remote = { id: "people", remote: true, commands: [cmd("p1", "Ana Paz")] };
    expect(filterGroups([remote], "30111222")).toEqual([remote]);
    expect(filterGroups([{ ...remote, commands: [] }], "30111222")).toEqual([]);
  });
});

describe("flattenNavigable", () => {
  it("flattens in order and skips disabled", () => {
    expect(flattenNavigable(groups).map((c) => c.id)).toEqual(["a", "b", "c", "e"]);
  });
});

describe("moveActiveIndex / clampActiveIndex", () => {
  it("wraps in both directions", () => {
    expect(moveActiveIndex(2, 3, 1)).toBe(0);
    expect(moveActiveIndex(0, 3, -1)).toBe(2);
    expect(moveActiveIndex(-1, 3, 1)).toBe(0);
    expect(moveActiveIndex(-1, 3, -1)).toBe(2);
    expect(moveActiveIndex(0, 0, 1)).toBe(-1);
  });
  it("clamps into range, defaulting to the first item", () => {
    expect(clampActiveIndex(5, 3)).toBe(2);
    expect(clampActiveIndex(-1, 3)).toBe(0);
    expect(clampActiveIndex(1, 0)).toBe(-1);
  });
});
