import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraTree } from "./KapiuaraTree";
import type { KapiuaraTreeNode } from "./treeLogic";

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
      { id: "ing", label: "Ingeniería", children: [{ id: "sis", label: "Sistemas" }] },
      { id: "eco", label: "Ciencias Económicas" }
    ]
  },
  { id: "bib", label: "Biblioteca" }
];

const item = (name: string) => screen.getByRole("treeitem", { name });

describe("KapiuaraTree (DOM)", () => {
  it("renders the APG tree structure with levels, positions and no axe violations", async () => {
    const { container } = renderKapiuara(
      <KapiuaraTree aria-label="Unidades" nodes={NODES} defaultExpanded={["fac"]} defaultSelected={["eco"]} />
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
    expect(eco.closest('[role="group"]')).toBe(fac.querySelector('[role="group"]'));
    expect(item("Rectorado")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("treeitem", { name: "Sistemas" })).toBeNull();
    // Roving tabindex: only the selected visible node is in the tab order.
    expect(eco).toHaveAttribute("tabindex", "0");
    expect(fac).toHaveAttribute("tabindex", "-1");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("moves with arrows, opens with Right, closes and climbs with Left, Home/End", async () => {
    const { user } = renderKapiuara(<KapiuaraTree aria-label="Unidades" nodes={NODES} />);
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
    const onSelectedChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraTree
        aria-label="Unidades"
        nodes={NODES}
        defaultExpanded={["rect"]}
        onSelectedChange={onSelectedChange}
      />
    );
    await user.tab();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onSelectedChange).toHaveBeenLastCalledWith(["sec"], expect.objectContaining({ id: "sec" }));
    expect(item("Secretaría Académica")).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown} ");
    expect(onSelectedChange).toHaveBeenCalledTimes(1);
    expect(item("Extensión")).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByText("Biblioteca"));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["bib"], expect.objectContaining({ id: "bib" }));
    expect(item("Biblioteca")).toHaveFocus();
  });

  it("multiple: aria-multiselectable and Space toggles each node", async () => {
    const onSelectedChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraTree aria-label="Unidades" nodes={NODES} multiple onSelectedChange={onSelectedChange} />
    );
    expect(screen.getByRole("tree")).toHaveAttribute("aria-multiselectable", "true");
    await user.tab();
    await user.keyboard(" {ArrowDown} ");
    expect(onSelectedChange).toHaveBeenLastCalledWith(
      ["rect", "fac"],
      expect.objectContaining({ id: "fac" })
    );
    await user.keyboard(" ");
    expect(onSelectedChange).toHaveBeenLastCalledWith(["rect"], expect.objectContaining({ id: "fac" }));
  });

  it("type-ahead focuses the next node starting with the typed text; * expands siblings", async () => {
    const { user } = renderKapiuara(<KapiuaraTree aria-label="Unidades" nodes={NODES} />);
    await user.tab();
    await user.keyboard("b");
    expect(item("Biblioteca")).toHaveFocus();
    await user.keyboard("{Home}*");
    expect(item("Rectorado")).toHaveAttribute("aria-expanded", "true");
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
  });

  it("controlled expanded: the parent decides; clicking the chevron asks to toggle", async () => {
    const onExpandedChange = vi.fn();
    const { user, container } = renderKapiuara(
      <KapiuaraTree aria-label="Unidades" nodes={NODES} expanded={[]} onExpandedChange={onExpandedChange} />
    );
    await user.click(container.querySelectorAll(".kapiuara-tree__toggle")[1]!);
    expect(onExpandedChange).toHaveBeenCalledWith(["fac"]);
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "false");
  });

  it("lazy children: onExpand fires, the node is busy while loading and then reveals its children", async () => {
    const Lazy = () => {
      const [nodes, setNodes] = useState<KapiuaraTreeNode[]>([
        { id: "inst", label: "Institutos", hasChildren: true }
      ]);
      return (
        <KapiuaraTree
          aria-label="Unidades"
          nodes={nodes}
          onExpand={(node) => {
            setNodes([{ ...node, loading: true }]);
          }}
          renderLabel={(node) => <strong>{node.label}</strong>}
        />
      );
    };
    const { user, container } = renderKapiuara(<Lazy />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    const inst = item("Institutos");
    expect(inst).toHaveAttribute("aria-expanded", "true");
    expect(inst).toHaveAttribute("aria-busy", "true");
    expect(inst).toHaveAccessibleDescription("Cargando…");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("passes native attributes to the root and labels override the copy", () => {
    renderKapiuara(
      <KapiuaraTree
        aria-label="Unidades"
        id="arbol"
        className="extra"
        data-testid="t"
        nodes={[{ id: "x", label: "X", hasChildren: true, loading: true }]}
        defaultExpanded={["x"]}
        labels={{ loading: "Loading…" }}
      />
    );
    const tree = screen.getByTestId("t");
    expect(tree).toHaveAttribute("id", "arbol");
    expect(tree).toHaveClass("kapiuara-tree", "extra");
    expect(item("X")).toHaveAccessibleDescription("Loading…");
  });

  it("ids with spaces or special characters still name and describe each item", async () => {
    const { container } = renderKapiuara(
      <KapiuaraTree
        aria-label="Unidades"
        nodes={[{ id: "unidad 1/a#b", label: "Unidad uno", hasChildren: true, loading: true }]}
        defaultExpanded={["unidad 1/a#b"]}
      />
    );
    const it1 = item("Unidad uno");
    expect(it1).toHaveAccessibleDescription("Cargando…");
    expect(it1.getAttribute("aria-labelledby")).not.toMatch(/\s/);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("handled keys are prevented even at the boundaries; * never feeds the type-ahead", async () => {
    const { user } = renderKapiuara(<KapiuaraTree aria-label="Unidades" nodes={NODES} />);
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
    const { user, rerender } = renderKapiuara(
      <KapiuaraTree
        aria-label="Unidades"
        nodes={[{ id: "i", label: "Institutos", hasChildren: true }]}
        onExpand={onExpand}
      />
    );
    await user.tab();
    await user.keyboard("{ArrowRight}{ArrowLeft}");
    expect(onExpand).toHaveBeenCalledTimes(1);
    rerender(
      <KapiuaraTree
        aria-label="Unidades"
        nodes={[{ id: "i", label: "Institutos", hasChildren: true, loading: true }]}
        onExpand={onExpand}
      />
    );
    await user.keyboard("{ArrowRight}{ArrowLeft}");
    expect(onExpand).toHaveBeenCalledTimes(1);
    rerender(
      <KapiuaraTree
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

  it("controlled selected: the parent decides", async () => {
    const onSelectedChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraTree
        aria-label="Unidades"
        nodes={NODES}
        selected={["bib"]}
        onSelectedChange={onSelectedChange}
      />
    );
    await user.click(screen.getByText("Rectorado"));
    expect(onSelectedChange).toHaveBeenCalledWith(["rect"], expect.objectContaining({ id: "rect" }));
    expect(item("Rectorado")).toHaveAttribute("aria-selected", "false");
    expect(item("Biblioteca")).toHaveAttribute("aria-selected", "true");
  });

  it("a focused disabled parent neither expands nor collapses from the keyboard", async () => {
    const onExpandedChange = vi.fn();
    const onExpand = vi.fn();
    const disabledNodes: KapiuaraTreeNode[] = [
      { id: "cerrado", label: "Cerrado", disabled: true, hasChildren: true },
      { id: "abierto", label: "Abierto", disabled: true, children: [{ id: "h", label: "Hijo" }] }
    ];
    const { user } = renderKapiuara(
      <KapiuaraTree
        aria-label="Unidades"
        nodes={disabledNodes}
        defaultExpanded={["abierto"]}
        onExpandedChange={onExpandedChange}
        onExpand={onExpand}
      />
    );
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(item("Cerrado")).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{ArrowDown}{ArrowLeft}");
    expect(item("Abierto")).toHaveAttribute("aria-expanded", "true");
    expect(onExpandedChange).not.toHaveBeenCalled();
    expect(onExpand).not.toHaveBeenCalled();
  });

  it("* does not duplicate ids already expanded", async () => {
    const onExpandedChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraTree
        aria-label="Unidades"
        nodes={NODES}
        defaultExpanded={["fac"]}
        onExpandedChange={onExpandedChange}
      />
    );
    await user.tab();
    await user.keyboard("*");
    expect(onExpandedChange).toHaveBeenLastCalledWith(["fac", "rect"]);
  });

  it("Enter/Space on interactive content from renderLabel activate it natively", async () => {
    const onAction = vi.fn();
    const onSelectedChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraTree
        aria-label="Unidades"
        nodes={[{ id: "bib", label: "Biblioteca" }]}
        onSelectedChange={onSelectedChange}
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
    expect(onSelectedChange).not.toHaveBeenCalled();
  });

  it("type-ahead ignores keys typed inside a control from renderLabel; arrows stay with the tree", async () => {
    const { user } = renderKapiuara(
      <KapiuaraTree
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
});
