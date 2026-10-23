import { describe, expect, it } from "vitest";
import {
  findAncestors,
  flattenVisible,
  isExpandable,
  matchTypeahead,
  needsChildren,
  TREE_KEYS,
  resolveTabStop,
  toggleExpandedId,
  toggleSelectedId,
  treeKeyAction,
  type KapiuaraTreeNode
} from "./treeLogic";

const NODES: KapiuaraTreeNode[] = [
  {
    id: "rect",
    label: "Rectorado",
    children: [
      { id: "sec", label: "Secretaría Académica" },
      { id: "ext", label: "Extensión", disabled: true }
    ]
  },
  {
    id: "fac",
    label: "Facultades",
    children: [
      {
        id: "ing",
        label: "Ingeniería",
        children: [{ id: "sis", label: "Sistemas" }]
      },
      { id: "eco", label: "Ciencias Económicas" }
    ]
  },
  { id: "lazy", label: "Institutos", hasChildren: true },
  { id: "bib", label: "Biblioteca" }
];

const ids = (expanded: string[]) => flattenVisible(NODES, expanded).map((v) => v.node.id);

describe("isExpandable", () => {
  it("is true with children or hasChildren (lazy), false for leaves and empty arrays", () => {
    expect(isExpandable(NODES[0]!)).toBe(true);
    expect(isExpandable(NODES[2]!)).toBe(true);
    expect(isExpandable(NODES[3]!)).toBe(false);
    expect(isExpandable({ id: "x", label: "X", children: [] })).toBe(false);
  });
});

describe("TREE_KEYS", () => {
  const CANDIDATE_KEYS = [
    ...TREE_KEYS,
    "Tab",
    "Escape",
    "Backspace",
    "Delete",
    "PageUp",
    "PageDown",
    "a",
    "s",
    "+",
    "-"
  ];
  const STATES: string[][] = [[], ["rect", "fac", "ing"]];
  const actionKeys = new Set(
    STATES.flatMap((expanded) =>
      flattenVisible(NODES, expanded).flatMap(({ node }) =>
        CANDIDATE_KEYS.filter(
          (key) =>
            treeKeyAction({
              key,
              nodes: NODES,
              visible: flattenVisible(NODES, expanded),
              focusId: node.id,
              expanded
            }) !== null
        )
      )
    )
  );

  it("is exactly the set of keys treeKeyAction acts on", () => {
    expect([...actionKeys].sort()).toEqual([...TREE_KEYS].sort());
  });
});

describe("needsChildren", () => {
  it("is true only for a lazy node whose children were not loaded and are not loading", () => {
    expect(needsChildren({ id: "a", label: "A", hasChildren: true })).toBe(true);
    expect(needsChildren({ id: "a", label: "A", hasChildren: true, loading: true })).toBe(false);
    expect(needsChildren({ id: "a", label: "A", hasChildren: true, children: [] })).toBe(false);
    expect(needsChildren({ id: "a", label: "A", children: [{ id: "b", label: "B" }] })).toBe(false);
    expect(needsChildren({ id: "a", label: "A" })).toBe(false);
  });
});

describe("flattenVisible", () => {
  it("only includes children of expanded nodes, in document order", () => {
    expect(ids([])).toEqual(["rect", "fac", "lazy", "bib"]);
    expect(ids(["fac"])).toEqual(["rect", "fac", "ing", "eco", "lazy", "bib"]);
    expect(ids(["fac", "ing"])).toEqual(["rect", "fac", "ing", "sis", "eco", "lazy", "bib"]);
  });

  it("does not reveal children of an expanded node under a collapsed ancestor", () => {
    expect(ids(["ing"])).toEqual(["rect", "fac", "lazy", "bib"]);
  });

  it("computes level, set size, position and parent", () => {
    const flat = flattenVisible(NODES, ["fac", "ing"]);
    const sis = flat.find((v) => v.node.id === "sis")!;
    expect(sis).toMatchObject({ level: 3, setSize: 1, posInSet: 1, parentId: "ing" });
    const eco = flat.find((v) => v.node.id === "eco")!;
    expect(eco).toMatchObject({ level: 2, setSize: 2, posInSet: 2, parentId: "fac" });
    expect(flat[0]).toMatchObject({ level: 1, setSize: 4, posInSet: 1, parentId: null });
  });
});

describe("findAncestors", () => {
  it("returns the path from the root to the parent", () => {
    expect(findAncestors(NODES, "sis")).toEqual(["fac", "ing"]);
    expect(findAncestors(NODES, "rect")).toEqual([]);
    expect(findAncestors(NODES, "missing")).toBeNull();
  });
});

describe("resolveTabStop", () => {
  it("keeps a visible focus id", () => {
    expect(resolveTabStop(NODES, flattenVisible(NODES, ["fac"]), "eco", [])).toBe("eco");
  });

  it("falls back to the nearest visible ancestor when the focused node got hidden", () => {
    expect(resolveTabStop(NODES, flattenVisible(NODES, []), "sis", [])).toBe("fac");
  });

  it("without focus uses the first visible selected node, then the first node", () => {
    expect(resolveTabStop(NODES, flattenVisible(NODES, []), null, ["sis", "bib"])).toBe("bib");
    expect(resolveTabStop(NODES, flattenVisible(NODES, []), null, [])).toBe("rect");
    expect(resolveTabStop([], [], null, [])).toBeNull();
  });
});

describe("toggleExpandedId / toggleSelectedId", () => {
  it("toggles expansion without mutating", () => {
    const start = ["fac"];
    expect(toggleExpandedId(start, "rect")).toEqual(["fac", "rect"]);
    expect(toggleExpandedId(start, "fac")).toEqual([]);
    expect(start).toEqual(["fac"]);
  });

  it("single selection replaces; multiple toggles", () => {
    expect(toggleSelectedId(["a"], "b", false)).toEqual(["b"]);
    expect(toggleSelectedId(["a"], "a", false)).toEqual(["a"]);
    expect(toggleSelectedId(["a"], "b", true)).toEqual(["a", "b"]);
    expect(toggleSelectedId(["a", "b"], "a", true)).toEqual(["b"]);
  });
});

describe("matchTypeahead", () => {
  const flat = flattenVisible(NODES, ["rect"]);
  // rect, sec, ext, fac, lazy, bib

  it("finds the next item whose label starts with the query, after the current one", () => {
    expect(matchTypeahead(flat, 0, "f")).toBe("fac");
    expect(matchTypeahead(flat, 0, "b")).toBe("bib");
  });

  it("ignores case and accents and wraps around", () => {
    expect(matchTypeahead(flat, 5, "R")).toBe("rect");
    const accents = flattenVisible(
      [
        { id: "a", label: "Árbol" },
        { id: "b", label: "Otro" }
      ],
      []
    );
    expect(matchTypeahead(accents, 1, "ar")).toBe("a");
  });

  it("a longer query keeps the current item when it still matches", () => {
    expect(matchTypeahead(flat, 1, "se")).toBe("sec");
  });

  it("repeating the same letter cycles through the matches", () => {
    const list = flattenVisible(
      [
        { id: "a1", label: "Arte" },
        { id: "a2", label: "Agro" },
        { id: "z", label: "Zoo" }
      ],
      []
    );
    expect(matchTypeahead(list, 0, "aa")).toBe("a2");
    expect(matchTypeahead(list, 1, "aa")).toBe("a1");
  });

  it("returns null without a match or with an empty query", () => {
    expect(matchTypeahead(flat, 0, "q")).toBeNull();
    expect(matchTypeahead(flat, 0, "")).toBeNull();
  });
});

describe("treeKeyAction", () => {
  const act = (key: string, focusId: string, expanded: string[] = []) =>
    treeKeyAction({ key, nodes: NODES, visible: flattenVisible(NODES, expanded), focusId, expanded });

  it("Up/Down move between visible items without wrapping", () => {
    expect(act("ArrowDown", "rect")).toEqual({ type: "focus", id: "fac" });
    expect(act("ArrowUp", "fac")).toEqual({ type: "focus", id: "rect" });
    expect(act("ArrowUp", "rect")).toBeNull();
    expect(act("ArrowDown", "bib")).toBeNull();
  });

  it("Home/End go to the first and last visible items", () => {
    expect(act("Home", "bib")).toEqual({ type: "focus", id: "rect" });
    expect(act("End", "rect", ["fac"])).toEqual({ type: "focus", id: "bib" });
  });

  it("Right opens a closed parent, then moves to its first child; does nothing on a leaf", () => {
    expect(act("ArrowRight", "fac")).toEqual({ type: "expand", id: "fac" });
    expect(act("ArrowRight", "fac", ["fac"])).toEqual({ type: "focus", id: "ing" });
    expect(act("ArrowRight", "bib")).toBeNull();
  });

  it("Right on an open lazy node without loaded children does nothing", () => {
    expect(act("ArrowRight", "lazy")).toEqual({ type: "expand", id: "lazy" });
    expect(act("ArrowRight", "lazy", ["lazy"])).toBeNull();
  });

  it("Left closes an open parent, otherwise moves to the parent", () => {
    expect(act("ArrowLeft", "fac", ["fac"])).toEqual({ type: "collapse", id: "fac" });
    expect(act("ArrowLeft", "eco", ["fac"])).toEqual({ type: "focus", id: "fac" });
    expect(act("ArrowLeft", "rect")).toBeNull();
  });

  it("Enter and Space select", () => {
    expect(act("Enter", "bib")).toEqual({ type: "select", id: "bib" });
    expect(act(" ", "bib")).toEqual({ type: "select", id: "bib" });
  });

  it("a disabled node is focusable but neither selects nor expands", () => {
    expect(act("ArrowDown", "sec", ["rect"])).toEqual({ type: "focus", id: "ext" });
    expect(act("Enter", "ext", ["rect"])).toBeNull();
    const disabledParent: KapiuaraTreeNode[] = [
      { id: "p", label: "P", disabled: true, children: [{ id: "c", label: "C" }] }
    ];
    expect(
      treeKeyAction({
        key: "ArrowRight",
        nodes: disabledParent,
        visible: flattenVisible(disabledParent, []),
        focusId: "p",
        expanded: []
      })
    ).toBeNull();
  });

  it("* expands every expandable sibling at the focused level", () => {
    expect(act("*", "rect")).toEqual({ type: "expandMany", ids: ["rect", "fac", "lazy"] });
    expect(act("*", "rect", ["rect", "fac", "lazy"])).toBeNull();
    expect(act("*", "ing", ["fac"])).toEqual({ type: "expandMany", ids: ["ing"] });
  });

  it("other keys or an unknown focus id do nothing", () => {
    expect(act("Tab", "rect")).toBeNull();
    expect(act("ArrowDown", "missing")).toBeNull();
  });
});
