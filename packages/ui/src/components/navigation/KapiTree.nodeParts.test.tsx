import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTree } from "./KapiTree";
import type { KapiTreeNode } from "./treeLogic";

const nodes: KapiTreeNode[] = [
  { id: "a", label: "Alumnos", count: 12 },
  { id: "b", label: "Mesas", count: 0 },
  { id: "c", label: "Ajustes", separatorBefore: true }
];

it("draws the icon as decoration and the count as part of the name", async () => {
  const { container } = renderKapi(
    <KapiTree
      aria-label="Menú"
      nodes={nodes}
      renderIcon={(node) => (node.id === "a" ? <svg data-testid="icon" /> : null)}
    />
  );
  expect(screen.getByRole("treeitem", { name: "Alumnos 12" })).toBeInTheDocument();
  expect(screen.getByRole("treeitem", { name: "Mesas 0" })).toBeInTheDocument();
  expect(screen.getByTestId("icon").parentElement).toHaveAttribute("aria-hidden", "true");
  expect(container.querySelectorAll(".kapi-tree__icon")).toHaveLength(1);
  expect(await axe(container)).toHaveNoViolations();
});

it("separates a node from the previous one, never the first of its level", () => {
  const { rerender } = renderKapi(<KapiTree aria-label="Menú" nodes={nodes} />);
  const item = () => screen.getByRole("treeitem", { name: "Ajustes" });
  expect(item()).toHaveClass("kapi-tree__item--separated");
  rerender(<KapiTree aria-label="Menú" nodes={nodes.slice(2)} />);
  expect(item()).not.toHaveClass("kapi-tree__item--separated");
});

it("works in the virtual tree too", () => {
  renderKapi(<KapiTree aria-label="Menú" nodes={nodes} virtual />);
  expect(screen.getByRole("treeitem", { name: "Alumnos 12" })).toBeInTheDocument();
  expect(screen.getByRole("treeitem", { name: "Ajustes" })).toHaveClass("kapi-tree__item--separated");
});
