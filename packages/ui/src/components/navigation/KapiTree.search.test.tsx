import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTree } from "./KapiTree";
import { searchTree, type KapiTreeNode } from "./treeLogic";

const NODES: KapiTreeNode[] = [
  { id: "rect", label: "Rectorado", children: [{ id: "sec", label: "Secretaría Académica" }] },
  {
    id: "fac",
    label: "Facultades",
    children: [
      {
        id: "ing",
        label: "Ingeniería",
        children: [
          { id: "sis", label: "Sistemas" },
          { id: "civ", label: "Ingeniería Civil" }
        ]
      },
      { id: "eco", label: "Ciencias Económicas" }
    ]
  },
  { id: "bib", label: "Biblioteca" }
];

const field = () => screen.getByRole("searchbox", { name: "Buscar" });
const names = () => screen.queryAllByRole("treeitem").map((el) => el.textContent);

describe("searchTree", () => {
  it("an empty query gives back the same nodes", () => {
    expect(searchTree(NODES, "  ").nodes).toBe(NODES);
  });

  it("keeps the ancestors of a match, open, without their other children", () => {
    const { nodes, openIds } = searchTree(NODES, "sistemas");
    expect(nodes.map((n) => n.id)).toEqual(["fac"]);
    expect(nodes[0]!.children!.map((n) => n.id)).toEqual(["ing"]);
    expect(nodes[0]!.children![0]!.children!.map((n) => n.id)).toEqual(["sis"]);
    expect(openIds).toEqual(["fac", "ing"]);
  });

  it("a match keeps all its children, and opens only for a match inside", () => {
    expect(searchTree(NODES, "facultades")).toEqual({ nodes: [NODES[1]], openIds: [] });
    const { nodes, openIds } = searchTree(NODES, "INGENIERIA");
    expect(nodes[0]!.children![0]!.children!.map((n) => n.id)).toEqual(["sis", "civ"]);
    expect(openIds).toEqual(["fac", "ing"]);
  });
});

describe("KapiTree searchable", () => {
  it("without it there is no field", () => {
    renderKapi(<KapiTree aria-label="Unidades" nodes={NODES} />);
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("shows the matches with their branch, and clearing brings back what was open", async () => {
    const onExpandedIdsChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={NODES}
        searchable
        defaultExpandedIds={["rect"]}
        onExpandedIdsChange={onExpandedIdsChange}
      />
    );
    const before = names();
    await user.type(field(), "economicas");
    expect(names()).toEqual(["Facultades", "Ciencias Económicas"]);
    const fac = screen.getByRole("treeitem", { name: "Facultades" });
    expect(fac).toHaveAttribute("aria-expanded", "true");
    expect(fac).toHaveAttribute("aria-setsize", "1");
    expect(await axe(container)).toHaveNoViolations();
    await user.clear(field());
    expect(names()).toEqual(before);
    expect(onExpandedIdsChange).not.toHaveBeenCalled();
  });

  it("a branch can be closed while searching, and the next query opens it again", async () => {
    const { user } = renderKapi(<KapiTree aria-label="Unidades" nodes={NODES} searchable />);
    await user.type(field(), "eco");
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("treeitem", { name: "Facultades" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(names()).toEqual(["Facultades"]);
    await user.type(field(), "n");
    expect(names()).toEqual(["Facultades", "Ciencias Económicas"]);
  });

  it("says when nothing matches, in the page and in the live region", async () => {
    const { user, container } = renderKapi(<KapiTree aria-label="Unidades" nodes={NODES} searchable />);
    await user.type(field(), "zzz");
    expect(screen.queryByRole("tree")).toBeNull();
    expect(container.querySelector(".kapi-tree__empty")).toHaveTextContent("Ningún elemento coincide.");
    expect(container.querySelector("[aria-live]")).toHaveTextContent("Ningún elemento coincide.");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("finds what is already loaded, and loading a match while searching works", async () => {
    const loadChildren = vi.fn(async () => [{ id: "sala", label: "Sala de lectura" }]);
    const { user } = renderKapi(
      <KapiTree
        aria-label="Unidades"
        nodes={[...NODES.slice(0, 1), { id: "bib", label: "Biblioteca", hasChildren: true }]}
        searchable
        loadChildren={loadChildren}
      />
    );
    await user.type(field(), "biblio");
    await user.keyboard("{ArrowDown}{ArrowRight}");
    expect(await screen.findByRole("treeitem", { name: "Sala de lectura" })).toBeInTheDocument();
    expect(loadChildren).toHaveBeenCalledTimes(1);
  });

  it("does not reorder a filtered list", async () => {
    const onReorder = vi.fn();
    const { user } = renderKapi(
      <KapiTree aria-label="Unidades" nodes={NODES} searchable onReorder={onReorder} />
    );
    await user.type(field(), "ec");
    act(() => screen.getByRole("treeitem", { name: "Rectorado" }).focus());
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("works with `virtual`", async () => {
    const { user } = renderKapi(<KapiTree aria-label="Unidades" nodes={NODES} searchable virtual />);
    await user.type(field(), "zzz");
    await user.clear(field());
    await user.type(field(), "sistemas");
    expect(names()).toEqual(["Facultades", "Ingeniería", "Sistemas"]);
  });
});
