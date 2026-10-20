import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyTree } from "./CapyTree";
import type { CapyTreeNode } from "./treeLogic";

const NODES: CapyTreeNode[] = [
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

describe("CapyTree (DOM)", () => {
  it("renders the APG tree structure with levels, positions and no axe violations", async () => {
    const { container } = renderSuave(
      <CapyTree aria-label="Unidades" nodes={NODES} defaultExpanded={["fac"]} defaultSelected={["eco"]} />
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
    const { user } = renderSuave(<CapyTree aria-label="Unidades" nodes={NODES} />);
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
    const onSelect = vi.fn();
    const { user } = renderSuave(
      <CapyTree aria-label="Unidades" nodes={NODES} defaultExpanded={["rect"]} onSelect={onSelect} />
    );
    await user.tab();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenLastCalledWith(["sec"], expect.objectContaining({ id: "sec" }));
    expect(item("Secretaría Académica")).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown} ");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(item("Extensión")).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByText("Biblioteca"));
    expect(onSelect).toHaveBeenLastCalledWith(["bib"], expect.objectContaining({ id: "bib" }));
    expect(item("Biblioteca")).toHaveFocus();
  });

  it("multiple: aria-multiselectable and Space toggles each node", async () => {
    const onSelect = vi.fn();
    const { user } = renderSuave(
      <CapyTree aria-label="Unidades" nodes={NODES} multiple onSelect={onSelect} />
    );
    expect(screen.getByRole("tree")).toHaveAttribute("aria-multiselectable", "true");
    await user.tab();
    await user.keyboard(" {ArrowDown} ");
    expect(onSelect).toHaveBeenLastCalledWith(["rect", "fac"], expect.objectContaining({ id: "fac" }));
    await user.keyboard(" ");
    expect(onSelect).toHaveBeenLastCalledWith(["rect"], expect.objectContaining({ id: "fac" }));
  });

  it("type-ahead focuses the next node starting with the typed text; * expands siblings", async () => {
    const { user } = renderSuave(<CapyTree aria-label="Unidades" nodes={NODES} />);
    await user.tab();
    await user.keyboard("b");
    expect(item("Biblioteca")).toHaveFocus();
    await user.keyboard("{Home}*");
    expect(item("Rectorado")).toHaveAttribute("aria-expanded", "true");
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
  });

  it("controlled expanded: the parent decides; clicking the chevron asks to toggle", async () => {
    const onExpandedChange = vi.fn();
    const { user, container } = renderSuave(
      <CapyTree aria-label="Unidades" nodes={NODES} expanded={[]} onExpandedChange={onExpandedChange} />
    );
    await user.click(container.querySelectorAll(".capy-tree__toggle")[1]!);
    expect(onExpandedChange).toHaveBeenCalledWith(["fac"]);
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "false");
  });

  it("lazy children: onExpand fires, the node is busy while loading and then reveals its children", async () => {
    const Lazy = () => {
      const [nodes, setNodes] = useState<CapyTreeNode[]>([
        { id: "inst", label: "Institutos", hasChildren: true }
      ]);
      return (
        <CapyTree
          aria-label="Unidades"
          nodes={nodes}
          onExpand={(node) => {
            setNodes([{ ...node, loading: true }]);
          }}
          renderLabel={(node) => <strong>{node.label}</strong>}
        />
      );
    };
    const { user, container } = renderSuave(<Lazy />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    const inst = item("Institutos");
    expect(inst).toHaveAttribute("aria-expanded", "true");
    expect(inst).toHaveAttribute("aria-busy", "true");
    expect(inst).toHaveAccessibleDescription("Cargando…");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("passes native attributes to the root and labels override the copy", () => {
    renderSuave(
      <CapyTree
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
    expect(tree).toHaveClass("capy-tree", "extra");
    expect(item("X")).toHaveAccessibleDescription("Loading…");
  });
});
