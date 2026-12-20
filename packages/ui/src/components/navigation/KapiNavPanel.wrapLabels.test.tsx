import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiNavPanel } from "./KapiNavPanel";
import type { KapiNavNode } from "./navModel";

const LONG = "Estado de Recursos y Gastos por Unidad Académica";
const TREE: KapiNavNode[] = [
  {
    id: "reportes",
    label: "Reportes",
    icon: <span>R</span>,
    children: [{ id: "estado", label: LONG, icon: <span>E</span> }]
  }
];

describe("KapiNavPanel con ítems de texto largo", () => {
  it("sin `wrapLabels` el texto recortado lleva el nombre completo como `title`", () => {
    renderKapi(<KapiNavPanel tree={TREE} currentId="estado" />);
    expect(screen.getByText(LONG)).toHaveAttribute("title", LONG);
    expect(screen.getByText(LONG)).not.toHaveClass("kapi-ctxitem__label--wrap");
  });

  it("con `wrapLabels` los ítems pasan el texto a dos líneas", () => {
    renderKapi(<KapiNavPanel tree={TREE} currentId="estado" wrapLabels />);
    expect(screen.getByText(LONG)).toHaveClass("kapi-ctxitem__label--wrap");
  });
});
