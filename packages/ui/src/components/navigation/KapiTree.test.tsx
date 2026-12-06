import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTree } from "./KapiTree";
import type { KapiTreeNode } from "./treeLogic";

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
      { id: "ing", label: "Ingeniería", children: [{ id: "sis", label: "Sistemas" }] },
      { id: "eco", label: "Ciencias Económicas" }
    ]
  },
  { id: "bib", label: "Biblioteca" }
];

const item = (name: string) => screen.getByRole("treeitem", { name });

describe("KapiTree (DOM)", () => {
  it("renders the APG tree structure with levels, positions and no axe violations", async () => {
    const { container } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={NODES}
        defaultExpandedIds={["fac"]}
        defaultSelectedIds={["eco"]}
      />
    );
    const tree = screen.getByRole("tree", { name: "Unidades" });
    expect(tree).not.toHaveAttribute("aria-multiselectable");
    const fac = item("Facultades");
    expect(fac).toHaveAttribute("aria-expanded", "true");
    expect(fac).toHaveAttribute("aria-level", "1");
    expect(fac).toHaveAttribute("aria-setsize", "3");
    expect(fac).toHaveAttribute("aria-posinset", "2");
    const eco = item("Ciencias Económicas");
    expect(eco).toHaveAttribute("aria-level", "2");
    expect(eco).toHaveAttribute("aria-selected", "true");
    expect(eco).not.toHaveAttribute("aria-expanded");
    // El grupo es HERMANO del treeitem, no su hijo: los dos cuelgan del mismo `<li role="none">`.
    // Desde 0.23.1 el rol vive en el div de la fila, para que el texto visible del nodo sea el suyo
    // y no el de toda su rama (WCAG 2.5.3). La jerarquía la declaran `aria-level`/`setsize`/
    // `posinset`, que esta misma prueba verifica arriba.
    expect(eco.closest('[role="group"]')).toBe(fac.parentElement?.querySelector('[role="group"]'));
    expect(item("Rectorado")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("treeitem", { name: "Sistemas" })).toBeNull();
    // Roving tabindex: only the selected visible node is in the tab order.
    expect(eco).toHaveAttribute("tabindex", "0");
    expect(fac).toHaveAttribute("tabindex", "-1");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("moves with arrows, opens with Right, closes and climbs with Left, Home/End", async () => {
    const { user } = renderKapi(<KapiTree aria-label="Unidades" nodes={NODES} />);
    await user.tab();
    expect(item("Rectorado")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(item("Facultades")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
    expect(item("Facultades")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(item("Ingeniería")).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(item("Sistemas")).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(item("Ingeniería")).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(item("Ingeniería")).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{End}");
    expect(item("Biblioteca")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(item("Rectorado")).toHaveFocus();
    expect(item("Rectorado")).toHaveAttribute("tabindex", "0");
  });

  it("selects with Enter/Space and click; disabled nodes do not select", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={NODES}
        defaultExpandedIds={["rect"]}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await user.tab();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["sec"], expect.objectContaining({ id: "sec" }));
    expect(item("Secretaría Académica")).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown} ");
    expect(onSelectedIdsChange).toHaveBeenCalledTimes(1);
    expect(item("Extensión")).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByText("Biblioteca"));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["bib"], expect.objectContaining({ id: "bib" }));
    expect(item("Biblioteca")).toHaveFocus();
  });

  it("multiple: aria-multiselectable and Space toggles each node", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTree aria-label="Unidades" nodes={NODES} multiple onSelectedIdsChange={onSelectedIdsChange} />
    );
    expect(screen.getByRole("tree")).toHaveAttribute("aria-multiselectable", "true");
    await user.tab();
    await user.keyboard(" {ArrowDown} ");
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(
      ["rect", "fac"],
      expect.objectContaining({ id: "fac" })
    );
    await user.keyboard(" ");
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["rect"], expect.objectContaining({ id: "fac" }));
  });

  it("type-ahead focuses the next node starting with the typed text; * expands siblings", async () => {
    const { user } = renderKapi(<KapiTree aria-label="Unidades" nodes={NODES} />);
    await user.tab();
    await user.keyboard("b");
    expect(item("Biblioteca")).toHaveFocus();
    await user.keyboard("{Home}*");
    expect(item("Rectorado")).toHaveAttribute("aria-expanded", "true");
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
  });

  it("controlled expandedIds: the parent decides; clicking the chevron asks to toggle", async () => {
    const onExpandedIdsChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={NODES}
        expandedIds={[]}
        onExpandedIdsChange={onExpandedIdsChange}
      />
    );
    await user.click(container.querySelectorAll(".kapi-tree__toggle")[1]!);
    expect(onExpandedIdsChange).toHaveBeenCalledWith(["fac"]);
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "false");
  });

  it("lazy children: onExpand fires, the node is busy while loading and then reveals its children", async () => {
    const Lazy = () => {
      const [nodes, setNodes] = useState<KapiTreeNode[]>([
        { id: "inst", label: "Institutos", hasChildren: true }
      ]);
      return (
        <KapiTree
          aria-label="Unidades"
          nodes={nodes}
          onExpand={(node) => {
            setNodes([{ ...node, loading: true }]);
          }}
          renderLabel={(node) => <strong>{node.label}</strong>}
        />
      );
    };
    const { user, container } = renderKapi(<Lazy />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    const inst = item("Institutos");
    expect(inst).toHaveAttribute("aria-expanded", "true");
    expect(inst).toHaveAttribute("aria-busy", "true");
    expect(inst).toHaveAccessibleDescription("Cargando…");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("passes native attributes to the root and labels override the copy", () => {
    renderKapi(
      <KapiTree
        aria-label="Unidades"
        id="arbol"
        className="extra"
        data-testid="t"
        nodes={[{ id: "x", label: "X", hasChildren: true, loading: true }]}
        defaultExpandedIds={["x"]}
        labels={{ loading: "Loading…" }}
      />
    );
    const tree = screen.getByTestId("t");
    expect(tree).toHaveAttribute("id", "arbol");
    expect(tree).toHaveClass("kapi-tree", "extra");
    expect(item("X")).toHaveAccessibleDescription("Loading…");
  });

  it("ids with spaces or special characters still name and describe each item", async () => {
    const { container } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={[{ id: "unidad 1/a#b", label: "Unidad uno", hasChildren: true, loading: true }]}
        defaultExpandedIds={["unidad 1/a#b"]}
      />
    );
    const it1 = item("Unidad uno");
    expect(it1).toHaveAccessibleDescription("Cargando…");
    expect(it1.getAttribute("aria-labelledby")).not.toMatch(/\s/);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("handled keys are prevented even at the boundaries; * never feeds the type-ahead", async () => {
    const { user } = renderKapi(<KapiTree aria-label="Unidades" nodes={NODES} />);
    await user.tab();
    const prevented: string[] = [];
    // React handles keydown at the root container: read the result once the event reaches the document.
    const listen = (e: KeyboardEvent) => {
      if (e.defaultPrevented) prevented.push(e.key);
    };
    document.addEventListener("keydown", listen);
    // Rectorado is first: Up/Home/Left do nothing but are still handled.
    await user.keyboard("{ArrowUp}{Home}{ArrowLeft}");
    await user.keyboard("{End}{ArrowDown}{ArrowRight}");
    expect(prevented).toEqual(["ArrowUp", "Home", "ArrowLeft", "End", "ArrowDown", "ArrowRight"]);
    // "*" expands siblings and is not typed into the buffer: "b" right after still jumps to Biblioteca.
    await user.keyboard("{Home}*b");
    expect(item("Biblioteca")).toHaveFocus();
    document.removeEventListener("keydown", listen);
  });

  it("onExpand is not called for a loading node nor for one whose children are loaded", async () => {
    const onExpand = vi.fn();
    const { user, rerender } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={[{ id: "i", label: "Institutos", hasChildren: true }]}
        onExpand={onExpand}
      />
    );
    await user.tab();
    await user.keyboard("{ArrowRight}{ArrowLeft}");
    expect(onExpand).toHaveBeenCalledTimes(1);
    rerender(
      <KapiTree
        aria-label="Unidades"
        nodes={[{ id: "i", label: "Institutos", hasChildren: true, loading: true }]}
        onExpand={onExpand}
      />
    );
    await user.keyboard("{ArrowRight}{ArrowLeft}");
    expect(onExpand).toHaveBeenCalledTimes(1);
    rerender(
      <KapiTree
        aria-label="Unidades"
        nodes={[
          { id: "i", label: "Institutos", hasChildren: true, children: [{ id: "c", label: "Centro" }] }
        ]}
        onExpand={onExpand}
      />
    );
    await user.keyboard("{ArrowRight}");
    expect(item("Centro")).toBeInTheDocument();
    expect(onExpand).toHaveBeenCalledTimes(1);
  });

  it("controlled selectedIds: the parent decides", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={NODES}
        selectedIds={["bib"]}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await user.click(screen.getByText("Rectorado"));
    expect(onSelectedIdsChange).toHaveBeenCalledWith(["rect"], expect.objectContaining({ id: "rect" }));
    expect(item("Rectorado")).toHaveAttribute("aria-selected", "false");
    expect(item("Biblioteca")).toHaveAttribute("aria-selected", "true");
  });

  it("a focused disabled parent neither expands nor collapses from the keyboard", async () => {
    const onExpandedIdsChange = vi.fn();
    const onExpand = vi.fn();
    const disabledNodes: KapiTreeNode[] = [
      { id: "cerrado", label: "Cerrado", disabled: true, hasChildren: true },
      { id: "abierto", label: "Abierto", disabled: true, children: [{ id: "h", label: "Hijo" }] }
    ];
    const { user } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={disabledNodes}
        defaultExpandedIds={["abierto"]}
        onExpandedIdsChange={onExpandedIdsChange}
        onExpand={onExpand}
      />
    );
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(item("Cerrado")).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{ArrowDown}{ArrowLeft}");
    expect(item("Abierto")).toHaveAttribute("aria-expanded", "true");
    expect(onExpandedIdsChange).not.toHaveBeenCalled();
    expect(onExpand).not.toHaveBeenCalled();
  });

  it("* does not duplicate ids already expanded", async () => {
    const onExpandedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={NODES}
        defaultExpandedIds={["fac"]}
        onExpandedIdsChange={onExpandedIdsChange}
      />
    );
    await user.tab();
    await user.keyboard("*");
    expect(onExpandedIdsChange).toHaveBeenLastCalledWith(["fac", "rect"]);
  });

  it("Enter/Space on interactive content from renderLabel activate it natively", async () => {
    const onAction = vi.fn();
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={[{ id: "bib", label: "Biblioteca" }]}
        onSelectedIdsChange={onSelectedIdsChange}
        renderLabel={(node) => (
          <>
            {node.label}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAction();
              }}
            >
              Ver
            </button>
          </>
        )}
      />
    );
    screen.getByRole("button", { name: "Ver" }).focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onAction).toHaveBeenCalledTimes(2);
    expect(onSelectedIdsChange).not.toHaveBeenCalled();
  });

  it("type-ahead ignores keys typed inside a control from renderLabel; arrows stay with the tree", async () => {
    const { user } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={[
          { id: "bib", label: "Biblioteca" },
          { id: "rect", label: "Rectorado" }
        ]}
        renderLabel={(node) => (
          <>
            {node.label}
            {node.id === "bib" && <input aria-label="Nota" />}
          </>
        )}
      />
    );
    const input = screen.getByRole("textbox", { name: "Nota" });
    input.focus();
    await user.keyboard("r");
    expect(input).toHaveFocus();
    expect(input).toHaveValue("r");
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("treeitem", { name: /Rectorado/ })).toHaveFocus();
  });

  it("wrap, guides, strongRoots and markSelected add their modifier classes to the root; none by default", () => {
    const { rerender } = renderKapi(<KapiTree aria-label="Unidades" data-testid="t" nodes={NODES} />);
    const tree = screen.getByTestId("t");
    expect(tree.className).not.toMatch(/kapi-tree--(wrap|guides|strong-roots|mark-selected)/);
    rerender(
      <KapiTree aria-label="Unidades" data-testid="t" nodes={NODES} wrap guides strongRoots markSelected />
    );
    expect(screen.getByTestId("t")).toHaveClass(
      "kapi-tree--mark-selected",
      "kapi-tree--wrap",
      "kapi-tree--guides",
      "kapi-tree--strong-roots"
    );
  });

  it("guides is ignored in virtual mode, which draws a flat list without groups", () => {
    renderKapi(<KapiTree aria-label="Unidades" data-testid="t" nodes={NODES} virtual guides />);
    expect(screen.getByTestId("t")).not.toHaveClass("kapi-tree--guides");
  });

  it("the level lives on the wrapping <li>, so a group inherits its parent's level for the guide", () => {
    const { container } = renderKapi(
      <KapiTree aria-label="Unidades" nodes={NODES} defaultExpandedIds={["fac", "ing"]} guides />
    );
    const group = item("Ingeniería").parentElement!.querySelector<HTMLElement>(":scope > .kapi-tree__group")!;
    expect(group.parentElement!.style.getPropertyValue("--kapi-tree-level")).toBe("2");
    const sistemasLi = item("Sistemas").parentElement!;
    expect(sistemasLi.tagName).toBe("LI");
    expect(sistemasLi.style.getPropertyValue("--kapi-tree-level")).toBe("3");
    expect(container.querySelector(".kapi-tree__row[style]")).toBeNull();
  });
});
