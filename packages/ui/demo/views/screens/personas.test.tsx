import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderKapi } from "../../../src/test/renderKapi";
import { axe } from "../../../src/test/axe";
import { renderScreen } from "./renderScreen";
import { PERSONAS, PERSPECTIVAS } from "../mock/personas";
import { getPersonaDetalle } from "../mock/personaDetalle";

const ctx = { go: vi.fn(), demoChrome: null };
const LOAD = { timeout: 3000 };

const mountList = () => {
  const s = renderScreen("personas", "", ctx);
  return renderKapi(
    <>
      {s.panel}
      {s.content}
    </>
  );
};

/** Follows `ctx.go` like the real router would, so picking a person swaps the whole screen. */
const Routed = ({ initial }: { initial: string }) => {
  const [route, setRoute] = useState({ section: "persona", param: initial });
  const s = renderScreen(route.section, route.param, {
    ...ctx,
    go: (_group, section, param = "") => setRoute({ section, param })
  });
  return (
    <>
      {s.panel}
      {s.content}
    </>
  );
};

const pageOf = (persona: (typeof PERSONAS)[number]) => PERSONAS.indexOf(persona);
const rowsWithRole = (rol: string) => PERSONAS.filter((p) => p.roles.some((r) => r.label === rol));

describe("Personas · listado (demo, DOM)", () => {
  beforeEach(() => ctx.go.mockClear());

  it("arranca en Participantes, con skeleton mientras carga", async () => {
    mountList();
    expect(screen.getByLabelText("Cargando personas")).toBeInTheDocument();
    expect(await screen.findByRole("table", {}, LOAD)).toBeInTheDocument();
    expect(screen.queryByLabelText("Cargando personas")).toBeNull();
    const group = screen.getByRole("radiogroup", { name: "Perspectiva" });
    expect(within(group).getByRole("radio", { name: /Participantes/ })).toBeChecked();
    expect(screen.getByText(`${rowsWithRole("Participante").length} personas`)).toBeInTheDocument();
  });

  it("los contadores: cuatro cifras no se agrupan (4760, no 4.760)", async () => {
    mountList();
    await screen.findByRole("table", {}, LOAD);
    const group = screen.getByRole("radiogroup", { name: "Perspectiva" });
    expect(PERSPECTIVAS.find((x) => x.id === "participantes")!.total).toBe(4760);
    expect(within(group).getByRole("radio", { name: /^Participantes\s*4760$/ })).toBeInTheDocument();
    expect(within(group).getByRole("radio", { name: /^Agentes\s*210$/ })).toBeInTheDocument();
    expect(within(group).getByRole("radio", { name: /^Campus\s*32$/ })).toBeInTheDocument();
    expect(within(group).queryByText("4.760")).toBeNull();
  });

  it("cambiar de perspectiva cambia lo que se lista", async () => {
    const { user } = mountList();
    await screen.findByRole("table", {}, LOAD);
    const agentes = rowsWithRole("Agente");
    await user.click(screen.getByRole("radio", { name: /Agentes/ }));
    expect(screen.getByRole("radio", { name: /Agentes/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: /Participantes/ })).not.toBeChecked();
    expect(screen.getByText(`${agentes.length} personas`)).toBeInTheDocument();
    const table = screen.getByRole("table");
    expect(within(table).getByText("Nicolás Fontana")).toBeInTheDocument();
    expect(within(table).queryByText("Ana Gómez")).toBeNull();
    // "Campus" is not modelled in the mock: it does not filter by role.
    await user.click(screen.getByRole("radio", { name: /Campus/ }));
    expect(screen.getByText(`${PERSONAS.length} personas`)).toBeInTheDocument();
  });

  it("cambiar de perspectiva vuelve a la página 1", async () => {
    const { user } = mountList();
    await screen.findByRole("table", {}, LOAD);
    await user.click(screen.getByRole("radio", { name: /Campus/ }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByText("2", { selector: "b" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /Agentes/ }));
    expect(screen.getByText("1", { selector: "b" })).toBeInTheDocument();
  });

  it("elegir una persona navega a su detalle", async () => {
    const { user } = mountList();
    await screen.findByRole("table", {}, LOAD);
    const first = PERSONAS.filter((p) => p.roles.some((r) => r.label === "Participante"))[0]!;
    const row = within(screen.getByRole("table")).getByText(first.nombre).closest("tr") as HTMLElement;
    await user.click(within(row).getByRole("button", { name: "Ver" }));
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "persona", first.id);
  });

  it("sin resultados muestra el estado vacío", async () => {
    const { user } = mountList();
    await screen.findByRole("table", {}, LOAD);
    await user.type(screen.getByLabelText("Buscar por nombre o DNI"), "zzzz-no-existe");
    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("recientes del panel: elegir una persona navega a su detalle", async () => {
    const { user } = mountList();
    await user.click(screen.getByRole("button", { name: new RegExp(PERSONAS[0]!.nombre) }));
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "persona", PERSONAS[0]!.id);
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = mountList();
    await screen.findByRole("table", {}, LOAD);
    await expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Personas · detalle (demo, DOM)", () => {
  const TABS = ["Resumen", "Inscripciones", "Historial", "Plan de estudio", "Aranceles", "Documentación"];
  const first = PERSONAS[0]!;
  const second = PERSONAS[1]!;

  it("las secciones son pestañas: cambiar de pestaña cambia el contenido", async () => {
    const { user } = renderKapi(<Routed initial={first.id} />);
    const tablist = screen.getByRole("tablist", { name: "Secciones" });
    expect(
      within(tablist)
        .getAllByRole("tab")
        .map((t) => t.textContent)
    ).toEqual(TABS);
    const resumen = within(tablist).getByRole("tab", { name: "Resumen" });
    expect(resumen).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Materias en curso")).toBeInTheDocument();

    await user.click(within(tablist).getByRole("tab", { name: "Inscripciones" }));
    expect(within(tablist).getByRole("tab", { name: "Inscripciones" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(resumen).toHaveAttribute("aria-selected", "false");
    expect(screen.getByText("Cursado · materias inscriptas")).toBeInTheDocument();
    expect(screen.queryByText("Materias en curso")).toBeNull();
  });

  it("el atajo «Ver historial» del resumen cambia a la pestaña Historial", async () => {
    const { user } = renderKapi(<Routed initial={first.id} />);
    await user.click(screen.getByRole("button", { name: "Ver historial" }));
    expect(screen.getByRole("tab", { name: "Historial" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Resumen" })).toHaveAttribute("aria-selected", "false");
  });

  it("las flechas del teclado navegan entre pestañas", async () => {
    const { user } = renderKapi(<Routed initial={first.id} />);
    const tab = (n: string) => screen.getByRole("tab", { name: n });
    tab("Resumen").focus();
    await user.keyboard("{ArrowRight}");
    expect(tab("Inscripciones")).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(tab("Resumen")).toHaveFocus();
  });

  it("dar de baja pide confirmación", async () => {
    const { user } = renderKapi(<Routed initial={first.id} />);
    await user.click(screen.getByRole("tab", { name: "Inscripciones" }));
    const d = getPersonaDetalle(first);
    await user.click(screen.getAllByRole("button", { name: "Dar de baja" })[0]!);
    const dialog = await screen.findByRole("dialog", { name: "¿Dar de baja?" });
    expect(dialog).toHaveTextContent(d.cursado[0]!.materia);
  });

  it("cambiar de persona desde Recientes remonta el contenido y resetea la pestaña (intencional)", async () => {
    const { user } = renderKapi(<Routed initial={first.id} />);
    await user.click(screen.getByRole("tab", { name: "Aranceles" }));
    expect(screen.getByRole("tab", { name: "Aranceles" })).toHaveAttribute("aria-selected", "true");
    // Pending state that also lives in <Content>: the career panel collapse.
    await user.click(screen.getByRole("button", { name: new RegExp(second.nombre) }));
    expect(screen.getByText(new RegExp(`DNI ${second.dni}`))).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Resumen" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Aranceles" })).toHaveAttribute("aria-selected", "false");
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(<Routed initial={first.id} />);
    await expect(await axe(container)).toHaveNoViolations();
  });
});
void pageOf;
