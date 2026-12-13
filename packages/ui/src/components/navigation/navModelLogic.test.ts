import { describe, expect, it } from "vitest";
import { deriveNav, findNavPath, firstLeaf, leafForRail, matchNavId, panelRuns } from "./navModelLogic";
import type { KapiNavNode } from "./navModel";
import { findAncestors } from "./treeLogic";

type Id = "inicio" | "tramites" | "abiertos" | "bandeja" | "vencidos" | "cerrados" | "ajustes";

// Rail (profundidad 0) → panel: ítem suelto o grupo (1) → subítem (2).
const TREE: KapiNavNode<Id>[] = [
  { id: "inicio", label: "Inicio", href: "/" },
  {
    id: "tramites",
    label: "Trámites",
    href: "/tramites",
    children: [
      {
        id: "abiertos",
        label: "Abiertos",
        href: "/tramites/abiertos",
        children: [
          { id: "bandeja", label: "Bandeja", href: "/tramites/abiertos/bandeja" },
          { id: "vencidos", label: "Vencidos", href: "/tramites/abiertos/vencidos" }
        ]
      },
      { id: "cerrados", label: "Cerrados", href: "/tramites/cerrados" }
    ]
  },
  { id: "ajustes", label: "Ajustes", href: "/ajustes" }
];

describe("findNavPath", () => {
  it("returns the nodes from the root to the node, inclusive", () => {
    expect(findNavPath(TREE, "vencidos")?.map((n) => n.id)).toEqual(["tramites", "abiertos", "vencidos"]);
  });
  it("returns null for an id that is not in the tree", () => {
    expect(findNavPath(TREE, "nope")).toBeNull();
  });
  it("is the same walk findAncestors uses (no second copy)", () => {
    expect(findAncestors(TREE, "vencidos")).toEqual(["tramites", "abiertos"]);
  });
});

describe("firstLeaf", () => {
  it("descends the first child until a node without children", () => {
    expect(firstLeaf(TREE[1]!).id).toBe("bandeja");
  });
  it("a node without children is its own first leaf", () => {
    expect(firstLeaf(TREE[0]!).id).toBe("inicio");
  });
  it("skips a group whose children list is empty (filterNav can leave one)", () => {
    const node: KapiNavNode = { id: "a", label: "A", children: [{ id: "b", label: "B", children: [] }] };
    expect(firstLeaf(node).id).toBe("b");
  });
});

describe("deriveNav", () => {
  it("derives rail, panel, open groups, leaf and breadcrumb from a deep id", () => {
    const nav = deriveNav(TREE, "vencidos");
    expect(nav.path).toEqual(["tramites", "abiertos", "vencidos"]);
    expect(nav.railId).toBe("tramites");
    expect(nav.panel?.id).toBe("tramites");
    expect(nav.openIds).toEqual(["abiertos"]);
    expect(nav.leafId).toBe("vencidos");
    expect(nav.breadcrumb).toEqual([
      { id: "tramites", label: "Trámites", href: "/tramites" },
      { id: "abiertos", label: "Abiertos", href: "/tramites/abiertos" },
      { id: "vencidos", label: "Vencidos", href: "/tramites/abiertos/vencidos" }
    ]);
  });

  it("an id with children resolves to its first leaf (a rail item opens its first page)", () => {
    const nav = deriveNav(TREE, "tramites");
    expect(nav.leafId).toBe("bandeja");
    expect(nav.path).toEqual(["tramites", "abiertos", "bandeja"]);
    expect(nav.openIds).toEqual(["abiertos"]);
  });

  it("with resolveToLeaf: false an area id marks only the area: no panel item, crumb stops there", () => {
    const nav = deriveNav(TREE, "tramites", { resolveToLeaf: false });
    expect(nav.railId).toBe("tramites");
    expect(nav.panel?.id).toBe("tramites");
    expect(nav.leafId).toBeNull();
    expect(nav.path).toEqual(["tramites"]);
    expect(nav.openIds).toEqual([]);
    expect(nav.breadcrumb).toEqual([{ id: "tramites", label: "Trámites", href: "/tramites" }]);
  });

  it("with resolveToLeaf: false a group id opens that group and marks no item", () => {
    const nav = deriveNav(TREE, "abiertos", { resolveToLeaf: false });
    expect(nav.path).toEqual(["tramites", "abiertos"]);
    expect(nav.openIds).toEqual(["abiertos"]);
    expect(nav.leafId).toBeNull();
  });

  it("with resolveToLeaf: false a leaf id derives the same state as before", () => {
    expect(deriveNav(TREE, "vencidos", { resolveToLeaf: false })).toEqual(deriveNav(TREE, "vencidos"));
  });

  it("a rail item without children has no panel", () => {
    const nav = deriveNav(TREE, "inicio");
    expect(nav.railId).toBe("inicio");
    expect(nav.panel).toBeNull();
    expect(nav.openIds).toEqual([]);
    expect(nav.leafId).toBe("inicio");
  });

  it("a first-level item without children opens no group", () => {
    expect(deriveNav(TREE, "cerrados").openIds).toEqual([]);
  });

  it("an unknown or null id derives an empty state", () => {
    for (const id of [null, undefined, "nope"])
      expect(deriveNav(TREE, id)).toEqual({
        path: [],
        railId: null,
        panel: null,
        openIds: [],
        leafId: null,
        breadcrumb: []
      });
  });

  it("omits href in the breadcrumb when the node has none", () => {
    const tree: KapiNavNode[] = [{ id: "a", label: "A", children: [{ id: "b", label: "B" }] }];
    const nav = deriveNav(tree, "b");
    expect(nav.breadcrumb).toEqual([
      { id: "a", label: "A" },
      { id: "b", label: "B" }
    ]);
  });
});

describe("matchNavId", () => {
  it("picks the longest prefix, by href by default", () => {
    expect(matchNavId(TREE, "/tramites/abiertos/vencidos/412")).toBe("vencidos");
    expect(matchNavId(TREE, "/tramites/cerrados")).toBe("cerrados");
    expect(matchNavId(TREE, "/tramites")).toBe("tramites");
  });
  it("matches whole segments only", () => {
    expect(matchNavId(TREE, "/tramitesx")).toBe("inicio");
    expect(matchNavId(TREE, "/ajustesx")).toBe("inicio");
  });
  it("returns null when nothing matches", () => {
    expect(matchNavId(TREE.slice(1), "/otra")).toBeNull();
  });
  it("accepts another way to read the path of a node", () => {
    const paths: Record<string, string> = { tramites: "#/t", cerrados: "#/t/c" };
    expect(matchNavId(TREE, "#/t/c", (n) => paths[n.id])).toBe("cerrados");
  });
});

describe("leafForRail", () => {
  it("without memory, goes to the first leaf of the rail item", () => {
    expect(leafForRail(TREE, "tramites", new Map())).toBe("bandeja");
  });
  it("goes back to the last leaf visited under that rail item", () => {
    expect(leafForRail(TREE, "tramites", new Map([["tramites", "cerrados" as Id]]))).toBe("cerrados");
  });
  it("ignores a remembered leaf that is no longer under that rail item (filterNav removed it)", () => {
    const tree = TREE.map((n) => (n.id === "tramites" ? { ...n, children: n.children?.slice(0, 1) } : n));
    expect(leafForRail(tree, "tramites", new Map([["tramites", "cerrados" as Id]]))).toBe("bandeja");
    expect(leafForRail(TREE, "tramites", new Map([["tramites", "ajustes" as Id]]))).toBe("bandeja");
  });
  it("null for a rail id that does not exist", () => {
    expect(leafForRail(TREE, "nope", new Map())).toBeNull();
  });
});

describe("panelRuns", () => {
  it("splits the panel into groups and runs of consecutive flat items, in order", () => {
    const nodes: KapiNavNode[] = [
      { id: "a", label: "A" },
      { id: "b", label: "B" },
      { id: "g", label: "G", children: [{ id: "g1", label: "G1" }] },
      { id: "c", label: "C" },
      { id: "e", label: "E", children: [] }
    ];
    expect(
      panelRuns(nodes).map((run) =>
        run.group ? `group:${run.group.id}` : run.items.map((n) => n.id).join(",")
      )
    ).toEqual(["a,b", "group:g", "c,e"]);
  });
});
