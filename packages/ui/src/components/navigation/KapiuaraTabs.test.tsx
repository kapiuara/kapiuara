import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraTabPanel, KapiuaraTabs } from "./KapiuaraTabs";

const tabs = [
  { id: "datos", label: "Datos" },
  { id: "notas", label: "Notas" },
  { id: "docs", label: "Documentos" }
];

const Owner = () => {
  const [active, setActive] = useState("datos");
  return <KapiuaraTabs tabs={tabs} value={active} onChange={setActive} aria-label="Secciones" />;
};

const WithPanels = () => {
  const [active, setActive] = useState("datos");
  return (
    <>
      <KapiuaraTabs tabs={tabs} value={active} onChange={setActive} aria-label="Secciones" idBase="sec" />
      {tabs.map((t) => (
        <KapiuaraTabPanel key={t.id} idBase="sec" tabId={t.id} active={t.id === active}>
          Contenido de {t.id}
        </KapiuaraTabPanel>
      ))}
    </>
  );
};

describe("KapiuaraTabs (DOM)", () => {
  it("tablist nombrado con la pestaña activa seleccionada", () => {
    renderKapiuara(<Owner />);
    expect(screen.getByRole("tablist", { name: "Secciones" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Datos" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Notas" })).toHaveAttribute("aria-selected", "false");
  });

  it("roving tabindex: sólo la activa entra al orden de tabulación", async () => {
    const { user } = renderKapiuara(<Owner />);
    expect(screen.getByRole("tab", { name: "Datos" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Notas" })).toHaveAttribute("tabindex", "-1");
    await user.tab();
    expect(screen.getByRole("tab", { name: "Datos" })).toHaveFocus();
  });

  it("las flechas (con vuelta), Home y End mueven selección y foco", async () => {
    const { user } = renderKapiuara(<Owner />);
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
    const { user } = renderKapiuara(<Owner />);
    await user.click(screen.getByRole("tab", { name: "Documentos" }));
    expect(screen.getByRole("tab", { name: "Documentos" })).toHaveAttribute("aria-selected", "true");
  });

  it("cada tab tiene un id estable y, sin paneles, no apunta a ids inexistentes", () => {
    renderKapiuara(<Owner />);
    const datos = screen.getByRole("tab", { name: "Datos" });
    expect(datos.id).not.toBe("");
    expect(datos).not.toHaveAttribute("aria-controls");
  });

  it("cada tab apunta a su tabpanel con aria-controls y el panel lo referencia con aria-labelledby", async () => {
    const { user, container } = renderKapiuara(<WithPanels />);
    const datos = screen.getByRole("tab", { name: "Datos" });
    const panel = screen.getByRole("tabpanel", { name: "Datos" });
    expect(datos).toHaveAttribute("id", "sec-tab-datos");
    expect(datos).toHaveAttribute("aria-controls", "sec-panel-datos");
    expect(panel).toHaveAttribute("id", "sec-panel-datos");
    expect(panel).toHaveAttribute("aria-labelledby", "sec-tab-datos");
    expect(panel).toHaveAttribute("tabindex", "0");
    expect(panel).toHaveTextContent("Contenido de datos");

    await user.click(screen.getByRole("tab", { name: "Notas" }));
    expect(screen.getByRole("tabpanel", { name: "Notas" })).toHaveTextContent("Contenido de notas");
    // Los paneles inactivos existen (las referencias siguen siendo válidas) pero ocultos.
    expect(container.querySelector("#sec-panel-datos")).toHaveAttribute("hidden");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("count pinta una píldora tras el label y el nombre accesible queda «Documentos 3»", async () => {
    const counted = [
      { id: "datos", label: "Datos" },
      { id: "docs", label: "Documentos", count: 3 },
      { id: "vacio", label: "Pendientes", count: 0 }
    ];
    const { container, user } = renderKapiuara(
      <KapiuaraTabs tabs={counted} value="datos" onChange={() => {}} aria-label="Secciones" />
    );
    const docs = screen.getByRole("tab", { name: "Documentos 3" });
    expect(docs.querySelector(".kapiuara-tabs__count")).toHaveTextContent("3");
    expect(screen.getByRole("tab", { name: "Pendientes 0" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Datos" }).querySelector(".kapiuara-tabs__count")).toBeNull();
    // El indicador sigue midiendo la pestaña activa (con o sin píldora).
    expect(container.querySelector(".kapiuara-tabs__indicator")).toBeInTheDocument();
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<Owner />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
