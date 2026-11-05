import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTree } from "./KapiTree";
import type { KapiTreeNode } from "./treeLogic";

/** 100 carpetas × 100 archivos = 10.100 nodos; todas abiertas = 10.100 visibles. */
const BIG: KapiTreeNode[] = Array.from({ length: 100 }, (_, f) => ({
  id: `f${f}`,
  label: `Carpeta ${f}`,
  children: Array.from({ length: 100 }, (_, i) => ({ id: `f${f}-${i}`, label: `Archivo ${f}.${i}` }))
}));
const ALL_OPEN = BIG.map((n) => n.id);

describe("KapiTree virtual (DOM)", () => {
  it("sin virtual anida grupos y dibuja todos los nodos visibles (sin cambios)", () => {
    const { container } = renderKapi(
      <KapiTree aria-label="Archivos" nodes={BIG.slice(0, 3)} defaultExpandedIds={["f0", "f1", "f2"]} />
    );
    expect(screen.getAllByRole("treeitem")).toHaveLength(303);
    expect(container.querySelectorAll('[role="group"]')).toHaveLength(3);
    expect(screen.getByRole("tree")).not.toHaveClass("kapi-tree--virtual");
  });

  it("virtual: lista plana, sólo una ventana de nodos, con nivel, tamaño y posición", async () => {
    const { container } = renderKapi(
      <KapiTree aria-label="Archivos" nodes={BIG} defaultExpandedIds={ALL_OPEN} virtual />
    );
    const drawn = screen.getAllByRole("treeitem");
    expect(drawn.length).toBeLessThan(40);
    expect(container.querySelector('[role="group"]')).toBeNull();
    const child = screen.getByRole("treeitem", { name: "Archivo 0.3" });
    expect(child).toHaveAttribute("aria-level", "2");
    expect(child).toHaveAttribute("aria-setsize", "100");
    expect(child).toHaveAttribute("aria-posinset", "4");
    expect(screen.getByRole("tree")).toHaveStyle({ maxHeight: "400px" });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("virtual: End enfoca el último nodo (fuera de la ventana) y Home vuelve al primero", async () => {
    const { user } = renderKapi(
      <KapiTree aria-label="Archivos" nodes={BIG} defaultExpandedIds={ALL_OPEN} virtual />
    );
    await user.tab();
    expect(screen.getByRole("treeitem", { name: "Carpeta 0" })).toHaveFocus();
    await user.keyboard("{End}");
    const last = screen.getByRole("treeitem", { name: "Archivo 99.99" });
    expect(last).toHaveFocus();
    expect(last).toHaveAttribute("aria-level", "2");
    expect(screen.queryByRole("treeitem", { name: "Carpeta 0" })).toBeNull();
    await user.keyboard("{Home}");
    expect(screen.getByRole("treeitem", { name: "Carpeta 0" })).toHaveFocus();
  });

  it("virtual: el type-ahead salta a un nodo no dibujado y lo enfoca", async () => {
    const nodes = [...BIG, { id: "zz", label: "Zeta" }];
    const { user } = renderKapi(
      <KapiTree aria-label="Archivos" nodes={nodes} defaultExpandedIds={ALL_OPEN} virtual />
    );
    await user.tab();
    await user.keyboard("z");
    expect(screen.getByRole("treeitem", { name: "Zeta" })).toHaveFocus();
  });

  it("virtual: si el nodo itinerante quedó fuera de la ventana, Tab llega al árbol y pasa el foco al nodo", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <>
        <button type="button">Antes</button>
        <KapiTree
          aria-label="Archivos"
          nodes={BIG}
          defaultExpandedIds={ALL_OPEN}
          virtual
          onSelectedIdsChange={onSelectedIdsChange}
        />
      </>
    );
    const tree = screen.getByRole("tree");
    act(() => {
      tree.scrollTop = 37 * 5000;
      fireEvent.scroll(tree);
    });
    expect(screen.queryByRole("treeitem", { name: "Carpeta 0" })).toBeNull();
    expect(tree).toHaveAttribute("tabindex", "0");
    await user.click(screen.getByRole("button", { name: "Antes" }));
    await user.tab();
    expect(screen.getByRole("treeitem", { name: "Carpeta 0" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["f0"], expect.objectContaining({ id: "f0" }));
  });

  it("virtual: expandir y colapsar recalcula la lista visible", async () => {
    const { user } = renderKapi(<KapiTree aria-label="Archivos" nodes={BIG} virtual />);
    expect(screen.getAllByRole("treeitem").length).toBeLessThan(40);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("treeitem", { name: "Carpeta 0" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("treeitem", { name: "Archivo 0.0" })).toHaveAttribute("aria-level", "2");
    await user.keyboard("{ArrowLeft}");
    expect(screen.queryByRole("treeitem", { name: "Archivo 0.0" })).toBeNull();
  });
});
