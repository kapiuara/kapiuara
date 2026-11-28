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
  type KapiTreeNode,
  moveSibling,
  withLoadedChildren,
  type KapiTreeLoad,
  withoutProjectedLoading,
  indexById
} from "./treeLogic";

const NODES: KapiTreeNode[] = [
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
    const disabledParent: KapiTreeNode[] = [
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

describe("withLoadedChildren", () => {
  const NODES: KapiTreeNode[] = [
    { id: "fac", label: "Facultades", hasChildren: true },
    { id: "rect", label: "Rectorado", children: [{ id: "sec", label: "Secretaría" }] }
  ];
  const HIJOS: KapiTreeNode[] = [{ id: "ing", label: "Ingeniería" }];

  it("returns the very same array when there is nothing to project", () => {
    // Identidad, no igualdad: es lo que mantiene estable el useMemo de los nodos visibles.
    expect(withLoadedChildren(NODES, new Map())).toBe(NODES);
  });

  it("projects `done` as the node's children, so the renderer cannot tell where they came from", () => {
    const loads = new Map<string, KapiTreeLoad>([["fac", { status: "done", children: HIJOS }]]);
    const out = withLoadedChildren(NODES, loads);
    expect(out[0]?.children).toEqual(HIJOS);
    // Y no toca al que ya traía los suyos.
    expect(out[1]).toBe(NODES[1]);
  });

  it("projects `loading` as `loading: true`, which is what drives aria-busy and the spinner", () => {
    const loads = new Map<string, KapiTreeLoad>([["fac", { status: "loading" }]]);
    const out = withLoadedChildren(NODES, loads);
    expect(out[0]?.loading).toBe(true);
    expect(out[0]?.children).toBeUndefined();
  });

  it("leaves `error` out, because a node has nowhere to carry it", () => {
    const loads = new Map<string, KapiTreeLoad>([["fac", { status: "error" }]]);
    const out = withLoadedChildren(NODES, loads);
    // Ni hijos ni loading: el error lo lee el componente del mismo mapa.
    expect(out[0]?.children).toBeUndefined();
    expect(out[0]?.loading).toBeUndefined();
  });

  it("reaches a nested node, not only the roots", () => {
    const anidado: KapiTreeNode[] = [
      { id: "rect", label: "Rectorado", children: [{ id: "sec", label: "Secretaría", hasChildren: true }] }
    ];
    const loads = new Map<string, KapiTreeLoad>([["sec", { status: "done", children: HIJOS }]]);
    const out = withLoadedChildren(anidado, loads);
    expect(out[0]?.children?.[0]?.children).toEqual(HIJOS);
  });

  it("does not touch a node with no load of its own", () => {
    const loads = new Map<string, KapiTreeLoad>([["otro", { status: "loading" }]]);
    const out = withLoadedChildren(NODES, loads);
    expect(out[0]).toBe(NODES[0]);
    expect(out[1]).toBe(NODES[1]);
  });
});

describe("moveSibling", () => {
  const ARBOL: KapiTreeNode[] = [
    {
      id: "fac",
      label: "Facultades",
      children: [
        { id: "ing", label: "Ingeniería" },
        { id: "eco", label: "Económicas" },
        { id: "sal", label: "Salud" }
      ]
    },
    { id: "bib", label: "Biblioteca" }
  ];
  const ids = (nodes: readonly KapiTreeNode[]): string[] =>
    nodes.flatMap((n) => [n.id, ...ids(n.children ?? [])]);

  it("moves a node one place among its siblings and reports what moved", () => {
    const r = moveSibling(ARBOL, "ing", 1);
    expect(ids(r!.nodes)).toEqual(["fac", "eco", "ing", "sal", "bib"]);
    expect(r!.detail).toMatchObject({ from: 0, to: 1, parentId: "fac", total: 3 });
    expect(r!.detail.node.id).toBe("ing");
  });

  it("moves it the other way too", () => {
    expect(ids(moveSibling(ARBOL, "sal", -1)!.nodes)).toEqual(["fac", "ing", "sal", "eco", "bib"]);
  });

  it("returns null at the edges of the level instead of changing the parent", () => {
    /* Es la decisión de diseño, no un detalle: un "mover abajo" que al llegar al último hermano
       saca al nodo de su padre no es un reordenamiento, es una mudanza que nadie pidió. */
    expect(moveSibling(ARBOL, "ing", -1)).toBeNull();
    expect(moveSibling(ARBOL, "sal", 1)).toBeNull();
  });

  it("moves a root among roots, with parentId null", () => {
    const r = moveSibling(ARBOL, "bib", -1);
    expect(ids(r!.nodes)).toEqual(["bib", "fac", "ing", "eco", "sal"]);
    expect(r!.detail).toMatchObject({ parentId: null, from: 1, to: 0, total: 2 });
  });

  it("returns null for an id that is not in the tree", () => {
    expect(moveSibling(ARBOL, "nada", 1)).toBeNull();
  });

  it("does not mutate, and keeps the identity of the branches it did not touch", () => {
    const copia = JSON.parse(JSON.stringify(ARBOL)) as KapiTreeNode[];
    const r = moveSibling(ARBOL, "ing", 1)!;
    expect(ARBOL).toEqual(copia);
    // `bib` no está en la rama que cambió, así que es el MISMO objeto.
    expect(r.nodes[1]).toBe(ARBOL[1]);
  });
});

describe("withoutProjectedLoading", () => {
  const CARGANDO = new Map([["fac", { status: "loading" } as const]]);

  it("saca el `loading` que puso la proyección", () => {
    const proyectado = [{ id: "fac", label: "Facultades", loading: true }];
    const original = indexById([{ id: "fac", label: "Facultades" }]);
    expect(withoutProjectedLoading(proyectado, CARGANDO, original)[0]).not.toHaveProperty("loading");
  });

  it("respeta el `loading` que puso el consumidor", () => {
    const proyectado = [{ id: "fac", label: "Facultades", loading: true }];
    // El consumidor lo marcó él mismo: no es estado del componente y no se toca.
    const original = indexById([{ id: "fac", label: "Facultades", loading: true }]);
    expect(withoutProjectedLoading(proyectado, CARGANDO, original)[0]?.loading).toBe(true);
  });

  it("los hijos cargados viajan: son el dato que se reordenó, no estado transitorio", () => {
    const proyectado = [
      { id: "fac", label: "Facultades", loading: true, children: [{ id: "ing", label: "Ing" }] }
    ];
    const original = indexById([{ id: "fac", label: "Facultades" }]);
    const salida = withoutProjectedLoading(proyectado, CARGANDO, original);
    expect(salida[0]?.children?.map((c) => c.id)).toEqual(["ing"]);
  });

  it("limpia también en profundidad, no sólo en la raíz", () => {
    const loads = new Map([["ing", { status: "loading" } as const]]);
    const proyectado = [
      { id: "fac", label: "Facultades", children: [{ id: "ing", label: "Ing", loading: true }] }
    ];
    const original = indexById([{ id: "fac", label: "Facultades", children: [{ id: "ing", label: "Ing" }] }]);
    const salida = withoutProjectedLoading(proyectado, loads, original);
    expect(salida[0]?.children?.[0]).not.toHaveProperty("loading");
  });

  it("un nodo sin carga en vuelo pasa igual", () => {
    const proyectado = [{ id: "bib", label: "Biblioteca" }];
    const salida = withoutProjectedLoading(proyectado, CARGANDO, indexById(proyectado));
    expect(salida[0]).toMatchObject({ id: "bib", label: "Biblioteca" });
  });
});

describe("indexById", () => {
  it("indexa en profundidad", () => {
    const idx = indexById([
      { id: "fac", label: "F", children: [{ id: "ing", label: "I" }] },
      { id: "bib", label: "B" }
    ]);
    expect([...idx.keys()].sort()).toEqual(["bib", "fac", "ing"]);
  });
});
