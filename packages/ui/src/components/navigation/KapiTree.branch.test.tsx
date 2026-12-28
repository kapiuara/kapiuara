import { useState } from "react";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTree, type KapiTreeProps } from "./KapiTree";
import { branchView, treeBranchOf, type KapiTreeNode } from "./treeLogic";

const NODES: KapiTreeNode[] = [
  {
    id: "gestion",
    label: "Gestión",
    children: [
      { id: "inicio", label: "Primeros pasos" },
      {
        id: "cambios",
        label: "Cambios",
        children: [{ id: "2026", label: "2026", children: [{ id: "v2", label: "v2.8.0 - 27/12/2026" }] }]
      }
    ]
  },
  { id: "portal", label: "Portal", children: [{ id: "alta", label: "Alta" }] },
  { id: "ayuda", label: "Ayuda" }
];
/** The first level opens as a branch, and so does "Cambios". */
const opens = (node: KapiTreeNode, level: number) => level === 1 || node.id === "cambios";

const Tree = (props: Partial<KapiTreeProps>) => (
  <KapiTree aria-label="Páginas" nodes={NODES} opensAsBranch={opens} {...props} />
);
const names = () => screen.getAllByRole("treeitem").map((el) => el.textContent);
const item = (name: string) => screen.getByRole("treeitem", { name });

describe("branch logic", () => {
  it("shows the children of the branch and where it goes back to", () => {
    expect(branchView(NODES, null, opens)).toBeNull();
    expect(branchView(NODES, "missing", opens)).toBeNull();
    const inner = branchView(NODES, "cambios", opens)!;
    expect(inner.node.id).toBe("cambios");
    expect(inner.parent?.id).toBe("gestion");
    expect(inner.between).toEqual([]);
    // "2026" is not a branch: going back to "cambios" has nothing to skip, but its own parent is found.
    expect(branchView(NODES, "2026", opens)!.parent?.id).toBe("cambios");
    expect(branchView(NODES, "gestion", opens)!.parent).toBeNull();
  });
  it("finds the branch where a node is seen", () => {
    expect(treeBranchOf(NODES, "v2", opens)).toBe("cambios");
    expect(treeBranchOf(NODES, "inicio", opens)).toBe("gestion");
    expect(treeBranchOf(NODES, "gestion", opens)).toBe("gestion");
    // A leaf of the first level is not a branch: there is nothing to enter.
    expect(treeBranchOf(NODES, "ayuda", opens)).toBeNull();
    expect(treeBranchOf(NODES, "missing", opens)).toBeNull();
  });
});

describe("KapiTree opensAsBranch", () => {
  it("entering shows only that branch, titled, and moves the focus to its first item", async () => {
    const onSelect = vi.fn();
    const onBranch = vi.fn();
    const { user, container } = renderKapi(
      <Tree onSelectedIdsChange={onSelect} onBranchIdChange={onBranch} />
    );
    expect(screen.queryByRole("button", { name: /Volver/ })).toBeNull();
    expect(item("Gestión")).not.toHaveAttribute("aria-expanded");
    await user.click(screen.getByText("Gestión"));
    expect(onSelect).toHaveBeenCalledWith(["gestion"], NODES[0]);
    expect(onBranch).toHaveBeenCalledWith("gestion");
    expect(names()).toEqual(["Primeros pasos", expect.stringContaining("Cambios")]);
    expect(screen.getByRole("tree", { name: "Gestión" })).toBeInTheDocument();
    expect(item("Primeros pasos")).toHaveFocus();
    expect(item("Primeros pasos")).toHaveAttribute("aria-level", "1");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("goes back one branch at a time and returns the focus to the node it came from", async () => {
    const { user } = renderKapi(<Tree defaultBranchId="cambios" />);
    await user.click(screen.getByRole("button", { name: "Volver a Gestión" }));
    expect(item("Cambios")).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Volver al inicio" }));
    expect(item("Gestión")).toHaveFocus();
    expect(names()).toHaveLength(3);
  });

  it("keyboard: right enters, left on the first level and Escape go back", async () => {
    const { user } = renderKapi(<Tree />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(item("Primeros pasos")).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowRight}");
    expect(item("2026")).toHaveFocus();
    // "2026" opens in place: left closes it first, and only then goes back.
    await user.keyboard("{ArrowRight}{ArrowLeft}");
    expect(item("2026")).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{ArrowLeft}");
    expect(item("Cambios")).toHaveFocus();
    const outer = vi.fn();
    document.addEventListener("keydown", outer);
    await user.keyboard("{Escape}");
    document.removeEventListener("keydown", outer);
    expect(item("Gestión")).toHaveFocus();
    expect((outer.mock.calls[0]![0] as KeyboardEvent).defaultPrevented).toBe(true);
    // At the start there is nowhere to go back to: Escape belongs to whoever contains the tree.
    expect(fireEvent.keyDown(item("Gestión"), { key: "Escape" })).toBe(true);
  });

  it("starts in the branch of the selected node, and does not take the focus", () => {
    renderKapi(<Tree selectedIds={["v2"]} defaultExpandedIds={["2026"]} />);
    expect(names()).toEqual(["2026", "v2.8.0 - 27/12/2026"]);
    expect(document.body).toHaveFocus();
  });

  it("controlled: the app decides, and a change from outside does not move the focus", () => {
    const Controlled = () => {
      const [branch, setBranch] = useState<string | null>("portal");
      return (
        <>
          <button type="button" onClick={() => setBranch("gestion")}>
            Ir
          </button>
          <Tree branchId={branch} onBranchIdChange={() => {}} />
        </>
      );
    };
    renderKapi(<Controlled />);
    expect(names()).toEqual(["Alta"]);
    fireEvent.click(screen.getByRole("button", { name: "Volver al inicio" }));
    expect(names()).toEqual(["Alta"]);
    const go = screen.getByRole("button", { name: "Ir" });
    act(() => go.focus());
    fireEvent.click(go);
    expect(names()).toHaveLength(2);
    expect(go).toHaveFocus();
  });

  it("the title selects the page of the branch", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<Tree defaultBranchId="gestion" onSelectedIdsChange={onSelect} />);
    await user.click(screen.getByRole("button", { name: "Gestión" }));
    expect(onSelect).toHaveBeenCalledWith(["gestion"], NODES[0]);
    expect(names()).toHaveLength(2);
  });

  it("does not lose what the app keeps open, nor expands the branches with *", async () => {
    const onExpanded = vi.fn();
    const { user } = renderKapi(
      <Tree
        opensAsBranch={(node) => node.id === "gestion"}
        defaultExpandedIds={["gestion"]}
        onExpandedIdsChange={onExpanded}
      />
    );
    expect(names()).toHaveLength(3);
    await user.tab();
    await user.keyboard("*");
    expect(onExpanded).toHaveBeenLastCalledWith(["gestion", "portal"]);
  });

  it("asks for the children of a branch that is not loaded yet", async () => {
    const load = vi.fn(async () => [{ id: "x", label: "Cargada" }]);
    const { user } = renderKapi(
      <KapiTree
        aria-label="Páginas"
        nodes={[{ id: "a", label: "A", hasChildren: true }]}
        opensAsBranch={() => true}
        loadChildren={load}
      />
    );
    await user.click(screen.getByText("A"));
    expect(screen.getByRole("button", { name: "A" })).toHaveFocus();
    await waitFor(() => expect(item("Cargada")).toBeInTheDocument());
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("a branch that fails to load says so and can be retried", async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error("no"))
      .mockResolvedValue([{ id: "x", label: "Cargada" }]);
    const { user } = renderKapi(
      <KapiTree
        aria-label="Páginas"
        nodes={[{ id: "a", label: "A", hasChildren: true }]}
        defaultBranchId="a"
        opensAsBranch={() => true}
        loadChildren={load}
      />
    );
    await user.click(await screen.findByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(item("Cargada")).toBeInTheDocument());
  });

  it("reordering inside a branch hands over the whole tree", async () => {
    const onReorder = vi.fn();
    const { user } = renderKapi(<Tree defaultBranchId="gestion" onReorder={onReorder} />);
    await user.tab();
    await user.tab();
    await user.tab();
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    const next = onReorder.mock.calls[0]![0] as KapiTreeNode[];
    expect(next.map((n) => n.id)).toEqual(["gestion", "portal", "ayuda"]);
    expect(next[0]!.children!.map((n) => n.id)).toEqual(["cambios", "inicio"]);
  });

  it("the search stays in the branch and is cleared when entering another one", async () => {
    const { user } = renderKapi(<Tree defaultBranchId="gestion" searchable />);
    await user.type(screen.getByRole("searchbox"), "cambios");
    expect(names()).toHaveLength(1);
    await user.click(screen.getByText("Cambios"));
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(names()).toEqual(["2026"]);
  });
});

describe("KapiTree branchBelow", () => {
  let width = 0;
  let resize: () => void = () => {};
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => width);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private readonly fn: () => void) {
          const before = resize;
          resize = () => {
            before();
            this.fn();
          };
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    resize = () => {};
  });
  const resizeTo = (px: number) => {
    width = px;
    act(() => resize());
  };

  it("with room it is the usual tree; without it, only the branch", async () => {
    width = 400;
    const { user } = renderKapi(<Tree branchBelow={300} />);
    expect(item("Gestión")).toHaveAttribute("aria-expanded", "false");
    await user.click(screen.getByText("Gestión"));
    expect(names()).toHaveLength(3);
    resizeTo(230);
    // The selected page decides where it lands.
    expect(names()).toEqual(["Primeros pasos", expect.stringContaining("Cambios")]);
    resizeTo(400);
    expect(screen.queryByRole("button", { name: /Volver/ })).toBeNull();
    expect(item("Gestión")).toHaveAttribute("aria-expanded", "true");
    expect(names()).toHaveLength(5);
  });

  it("does not loop on a branch that is still loading", () => {
    width = 230;
    renderKapi(
      <KapiTree
        aria-label="P"
        nodes={[{ id: "a", label: "A", hasChildren: true }]}
        opensAsBranch={() => true}
        defaultBranchId="a"
        branchBelow={300}
        loadChildren={() => new Promise<never>(() => {})}
      />
    );
    expect(screen.getByRole("button", { name: "Volver al inicio" })).toBeInTheDocument();
  });
});

describe("KapiTree: narrow panels", () => {
  it("limits the indent (3 levels by default) without touching aria-level", () => {
    const all = ["gestion", "cambios", "2026"];
    const { container } = renderKapi(<KapiTree aria-label="P" nodes={NODES} defaultExpandedIds={all} />);
    const root = container.querySelector<HTMLElement>(".kapi-tree")!;
    expect(root.style.getPropertyValue("--kapi-tree-max-indent")).toBe("3");
    expect(item("v2.8.0 - 27/12/2026")).toHaveAttribute("aria-level", "4");
  });

  it("shows the whole name of a cut label on hover and on focus", () => {
    const width = (name: "scrollWidth" | "clientWidth", value: number) =>
      vi.spyOn(HTMLElement.prototype, name, "get").mockReturnValue(value);
    const spies = [width("scrollWidth", 200), width("clientWidth", 60)];
    renderKapi(<KapiTree aria-label="P" nodes={NODES} />);
    const row = screen.getByText("Portal");
    expect(document.querySelector(".kapi-tip__bubble")).toBeNull();
    fireEvent.mouseOver(row);
    expect(document.querySelector(".kapi-tip[data-open] .kapi-tip__bubble")).toHaveTextContent("Portal");
    fireEvent.mouseLeave(screen.getByRole("tree"));
    expect(document.querySelector(".kapi-tip__bubble")).toBeNull();
    act(() => item("Gestión").focus());
    expect(document.querySelector(".kapi-tip__bubble")).toHaveTextContent("Gestión");
    spies.forEach((spy) => spy.mockRestore());
  });
});
