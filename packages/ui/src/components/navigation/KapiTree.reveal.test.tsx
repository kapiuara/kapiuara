import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTree, type KapiTreeProps } from "./KapiTree";
import type { KapiTreeNode } from "./treeLogic";

const NODES: KapiTreeNode[] = [
  {
    id: "gestion",
    label: "Gestión",
    children: [
      { id: "inicio", label: "Primeros pasos" },
      { id: "cambios", label: "Cambios", children: [{ id: "v2", label: "Versión dos" }] }
    ]
  },
  { id: "portal", label: "Portal", children: [{ id: "alta", label: "Alta" }] },
  { id: "ayuda", label: "Ayuda" }
];
const opens = (node: KapiTreeNode, level: number) => level === 1 || node.id === "cambios";
const names = () => screen.getAllByRole("treeitem").map((el) => el.textContent);
const item = (name: string) => screen.getByRole("treeitem", { name });

describe("KapiTree revealSelected", () => {
  afterEach(() => vi.restoreAllMocks());
  /** A 100px tall panel; every row is 30px tall and starts at 40px times its index. */
  const measure = () =>
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const panel = document.querySelector<HTMLElement>("[data-panel]");
      if (this === panel) return new DOMRect(0, 0, 200, 100);
      const at = [...document.querySelectorAll("[role=treeitem]")].findIndex((el) => el.contains(this));
      return at < 0 ? new DOMRect() : new DOMRect(0, at * 40 - (panel?.scrollTop ?? 0), 200, 30);
    });
  const Panel = (props: Partial<KapiTreeProps>) => (
    <div data-panel="" style={{ overflowY: "auto", height: 100 }}>
      <KapiTree aria-label="P" nodes={NODES} defaultExpandedIds={["gestion", "cambios"]} {...props} />
    </div>
  );
  const scrolled = () => document.querySelector<HTMLElement>("[data-panel]")!.scrollTop;

  it("scrolls its own panel, just enough, on mount and when the selection changes", () => {
    measure();
    const { rerender } = renderKapi(<Panel revealSelected selectedIds={["ayuda"]} />);
    // Row 5: 200 to 230, in a 100px view.
    expect(scrolled()).toBe(130);
    rerender(<Panel revealSelected selectedIds={["portal"]} />);
    expect(scrolled()).toBe(130);
    rerender(<Panel revealSelected selectedIds={["gestion"]} />);
    expect(scrolled()).toBe(0);
  });

  it("waits for the node to be drawn", () => {
    measure();
    const { rerender } = renderKapi(<Panel revealSelected selectedIds={["alta"]} />);
    expect(scrolled()).toBe(0);
    rerender(<Panel revealSelected selectedIds={["alta"]} expandedIds={["gestion", "cambios", "portal"]} />);
    expect(scrolled()).toBe(130);
  });

  it("stops waiting when the person opens or closes something", async () => {
    measure();
    const { user } = renderKapi(<Panel revealSelected selectedIds={["alta"]} />);
    await user.click(item("Cambios").querySelector(".kapi-tree__toggle")!);
    await user.click(item("Portal").querySelector(".kapi-tree__toggle")!);
    expect(names()).toContain("Alta");
    expect(scrolled()).toBe(0);
  });

  it("with `multiple`, unselecting a node does not jump to another selected one", () => {
    measure();
    const { rerender } = renderKapi(<Panel revealSelected multiple selectedIds={["gestion", "ayuda"]} />);
    expect(scrolled()).toBe(130);
    rerender(<Panel revealSelected multiple selectedIds={["gestion"]} />);
    expect(scrolled()).toBe(130);
    rerender(<Panel revealSelected multiple selectedIds={["gestion", "inicio"]} />);
    expect(scrolled()).toBe(40);
  });

  it("with `virtual`, scrolls the list to a node that was not drawn", () => {
    const many = Array.from({ length: 300 }, (_, i) => ({ id: `n${i}`, label: `Nodo ${i}` }));
    renderKapi(
      <KapiTree aria-label="V" nodes={many} virtual maxHeight={300} revealSelected selectedIds={["n250"]} />
    );
    expect(screen.getByRole("tree").scrollTop).toBeGreaterThan(1000);
  });

  it("shows the selected node again when the search is cleared", async () => {
    measure();
    const { user } = renderKapi(<Panel revealSelected searchable selectedIds={["ayuda"]} />);
    const panel = document.querySelector<HTMLElement>("[data-panel]")!;
    await user.type(screen.getByRole("searchbox"), "ayuda");
    panel.scrollTop = 0;
    await user.clear(screen.getByRole("searchbox"));
    expect(scrolled()).toBe(130);
  });

  it("does nothing without the prop", () => {
    measure();
    renderKapi(<Panel selectedIds={["ayuda"]} />);
    expect(scrolled()).toBe(0);
  });
});

describe("KapiTree searchScope", () => {
  const Tree = (props: Partial<KapiTreeProps>) => (
    <KapiTree aria-label="Páginas" nodes={NODES} opensAsBranch={opens} searchable {...props} />
  );
  const type = async (user: ReturnType<typeof renderKapi>["user"], text: string) =>
    user.type(screen.getByRole("searchbox", { name: "Buscar" }), text);

  it("`all` finds outside the open branch, with its path, and clearing goes back to the branch", async () => {
    const { user, container } = renderKapi(<Tree searchScope="all" defaultBranchId="portal" />);
    expect(names()).toEqual(["Alta"]);
    await type(user, "dos");
    expect(names()).toEqual(["Gestión", "Cambios", "Versión dos"]);
    expect(screen.getByRole("tree", { name: "Páginas" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Volver al inicio" })).toBeNull();
    expect(item("Cambios")).toHaveAttribute("aria-expanded", "true");
    expect(await axe(container)).toHaveNoViolations();
    await user.clear(screen.getByRole("searchbox"));
    expect(names()).toEqual(["Alta"]);
    expect(screen.getByRole("button", { name: "Volver al inicio" })).toBeInTheDocument();
  });

  it("choosing a result opens the branch where it lives", async () => {
    const onBranch = vi.fn();
    const onSelect = vi.fn();
    const { user } = renderKapi(
      <Tree
        searchScope="all"
        defaultBranchId="portal"
        onBranchIdChange={onBranch}
        onSelectedIdsChange={onSelect}
      />
    );
    await type(user, "dos");
    await user.click(screen.getByText("Versión dos"));
    expect(onSelect).toHaveBeenLastCalledWith(["v2"], expect.anything());
    expect(onBranch).toHaveBeenLastCalledWith("cambios");
    await user.clear(screen.getByRole("searchbox"));
    expect(names()).toEqual(["Versión dos"]);
  });

  it("choosing a branch among the results enters it, and closing it in place only folds it", async () => {
    const { user, container } = renderKapi(<Tree searchScope="all" defaultBranchId="portal" />);
    await type(user, "dos");
    await user.click(item("Cambios").querySelector(".kapi-tree__toggle")!);
    expect(names()).toEqual(["Gestión", "Cambios"]);
    await user.click(screen.getByText("Cambios"));
    expect(names()).toEqual(["Versión dos"]);
    expect(container.querySelector<HTMLInputElement>("input")!.value).toBe("");
  });

  it("by default it still searches only the open branch", async () => {
    const { user } = renderKapi(<Tree defaultBranchId="portal" />);
    await type(user, "dos");
    expect(screen.queryAllByRole("treeitem")).toEqual([]);
    expect(screen.getByRole("button", { name: "Volver al inicio" })).toBeInTheDocument();
  });
});
