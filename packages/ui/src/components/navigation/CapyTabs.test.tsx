import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyTabs } from "./CapyTabs";

const tabs = [
  { id: "datos", label: "Datos" },
  { id: "notas", label: "Notas" },
  { id: "docs", label: "Documentos" }
];

const Owner = () => {
  const [active, setActive] = useState("datos");
  return <CapyTabs tabs={tabs} active={active} onChange={setActive} ariaLabel="Secciones" />;
};

describe("CapyTabs (DOM)", () => {
  it("tablist nombrado con la pestaña activa seleccionada", () => {
    renderSuave(<Owner />);
    expect(screen.getByRole("tablist", { name: "Secciones" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Datos" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Notas" })).toHaveAttribute("aria-selected", "false");
  });

  it("roving tabindex: sólo la activa entra al orden de tabulación", async () => {
    const { user } = renderSuave(<Owner />);
    expect(screen.getByRole("tab", { name: "Datos" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Notas" })).toHaveAttribute("tabindex", "-1");
    await user.tab();
    expect(screen.getByRole("tab", { name: "Datos" })).toHaveFocus();
  });

  it("las flechas (con vuelta), Home y End mueven selección y foco", async () => {
    const { user } = renderSuave(<Owner />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    const notas = screen.getByRole("tab", { name: "Notas" });
    expect(notas).toHaveAttribute("aria-selected", "true");
    expect(notas).toHaveAttribute("tabindex", "0");
    expect(notas).toHaveFocus();

    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Documentos" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Datos" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Documentos" })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Datos" })).toHaveAttribute("aria-selected", "true");
  });

  it("click selecciona", async () => {
    const { user } = renderSuave(<Owner />);
    await user.click(screen.getByRole("tab", { name: "Documentos" }));
    expect(screen.getByRole("tab", { name: "Documentos" })).toHaveAttribute("aria-selected", "true");
  });

  // Gap conocido para el batch de a11y: CapyTabs no renderiza paneles, así que no hay
  // `role="tabpanel"` ni `aria-controls`/`aria-labelledby` que los vinculen.
  it.todo("cada tab apunta a su tabpanel con aria-controls y el panel lo referencia con aria-labelledby");

  it("no tiene violaciones de axe", async () => {
    const { container } = renderSuave(<Owner />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
