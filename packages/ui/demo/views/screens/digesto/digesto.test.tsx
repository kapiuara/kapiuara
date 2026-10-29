import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { axe } from "../../../../src/test/axe";
import { renderKapi } from "../../../../src/test/renderKapi";
import { renderScreen } from "../index";
import { FILTROS_VACIOS, buscar, citaCorta, contadorNormas } from "./digestoLogic";
import { NORMAS, getNorma } from "./mock";

const ctx = { go: vi.fn(), demoChrome: null };
const mount = (section: string, param = "") => {
  const s = renderScreen(section, param, ctx);
  return renderKapi(
    <>
      {s.panel}
      {s.content}
      {s.overlays}
    </>
  );
};

const q = (texto: string) => buscar(NORMAS, { ...FILTROS_VACIOS, q: texto });
const contador = () => screen.getByText(/normas? encontradas?$/);

// Recorre las dos pantallas del Digesto clic a clic: un flujo roto del demo pone `pnpm check` en rojo.
describe("Digesto · buscador (demo, DOM)", () => {
  beforeEach(() => ctx.go.mockClear());

  it("arranca con una búsqueda precargada y sus resultados", () => {
    const { container } = mount("digesto");
    const caja = screen.getByRole("textbox", { name: "Buscar normas" });
    expect(caja).toHaveAttribute("placeholder", "Buscar por tema, número o texto");
    expect(caja).toHaveValue("reglamento");
    expect(contador()).toHaveTextContent(contadorNormas(q("reglamento").length));
    expect(contador()).toHaveAttribute("aria-live", "polite");
    // Un artículo por resultado; el primero es la mejor coincidencia.
    expect(screen.getAllByRole("article")).toHaveLength(q("reglamento").length);
    expect(screen.getByText("Mejor coincidencia", { selector: "span" })).toBeInTheDocument();
    // La cita va en monoespaciada (un <code> con la clase del demo).
    expect(container.querySelector("article code")).toHaveClass("dg-cita");
  });

  it("los tabs por tipo llevan su contador, y elegir uno filtra", async () => {
    const { user } = mount("digesto");
    const todo = screen.getByRole("tab", { name: /^Todo/ });
    expect(todo).toHaveTextContent(String(q("reglamento").length));
    expect(todo).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("tab", { name: /^Resolución/ }));
    const resoluciones = q("reglamento").filter((n) => n.tipo === "Resolución").length;
    expect(contador()).toHaveTextContent(contadorNormas(resoluciones));
    expect(screen.getByRole("tab", { name: /^Resolución/ })).toHaveAttribute("aria-selected", "true");
  });

  it("filtrar por una faceta cambia el contador, y una opción con cantidad N deja N resultados", async () => {
    const { user } = mount("digesto");
    const vigentes = q("reglamento").filter((n) => n.vigencia === "vigente").length;
    const opcion = screen.getByRole("button", { name: /^Solo vigentes/ });
    expect(opcion).toHaveTextContent(String(vigentes));
    expect(opcion).toHaveAttribute("aria-pressed", "false");
    await user.click(opcion);
    expect(contador()).toHaveTextContent(contadorNormas(vigentes));
    expect(screen.getByRole("button", { name: /^Solo vigentes/ })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Desde 2026" }));
    expect(screen.getByRole("button", { name: "Desde 2026" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: /^Rectorado/ }));
    // Vigentes y de Rectorado y desde 2026 y que hablen de «reglamento»: no hay ninguna.
    expect(contador()).toHaveTextContent("0 normas encontradas");
  });

  it("buscar otro texto actualiza los resultados; 1 resultado va en singular", async () => {
    const { user } = mount("digesto");
    const caja = screen.getByRole("textbox", { name: "Buscar normas" });
    await user.clear(caja);
    await user.type(caja, "ord 504/2023");
    // Escribir no busca: hace falta enviar.
    expect(contador()).toHaveTextContent(contadorNormas(q("reglamento").length));
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    expect(contador()).toHaveTextContent("1 norma encontrada");
    expect(screen.getByText(citaCorta(getNorma("ord-504-2023")!))).toBeInTheDocument();
  });

  it("sin resultados: el título nombra la búsqueda y ofrece las cuatro sugerencias", async () => {
    const { user } = mount("digesto");
    const caja = screen.getByRole("textbox", { name: "Buscar normas" });
    await user.clear(caja);
    await user.type(caja, "xyzzy{Enter}");
    expect(contador()).toHaveTextContent("0 normas encontradas");
    expect(screen.getByText("No se encontraron normas para «xyzzy»")).toBeInTheDocument();
    for (const s of [
      "Revise la ortografía de las palabras.",
      "Use menos palabras o palabras más generales.",
      "Quite alguno de los filtros aplicados.",
      "Si busca una norma por número, pruebe con el tipo y el año: «ord 504/2023»."
    ]) {
      expect(screen.getByText(s)).toBeInTheDocument();
    }
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("«Más filtros» aplica todos los cambios juntos al cerrar", async () => {
    const { user } = mount("digesto");
    const antes = q("reglamento").length;
    await user.click(screen.getByRole("button", { name: "Más filtros" }));
    const panel = await screen.findByRole("dialog", { name: "Más filtros" });
    for (const grupo of ["Tipo", "Vigencia", "Emitida por", "Año"]) {
      expect(within(panel).getByRole("group", { name: grupo })).toBeInTheDocument();
    }
    await user.click(within(panel).getByRole("radio", { name: "Resolución" }));
    await user.click(within(panel).getByRole("radio", { name: "Vigente" }));
    const esperados = q("reglamento").filter(
      (n) => n.tipo === "Resolución" && n.vigencia === "vigente"
    ).length;
    // Hasta cerrar no se aplicó nada: el contador de la página sigue igual y el botón dice cuántos habría.
    expect(contador()).toHaveTextContent(contadorNormas(antes));
    await user.click(within(panel).getByRole("button", { name: `Ver ${esperados} resultados` }));
    expect(contador()).toHaveTextContent(contadorNormas(esperados));
    expect(screen.getByRole("tab", { name: /^Resolución/ })).toHaveAttribute("aria-selected", "true");
  });

  it("«Limpiar» vacía el borrador y «Ver 1 resultado» va en singular", async () => {
    const { user } = mount("digesto");
    await user.click(screen.getByRole("button", { name: "Más filtros" }));
    const panel = await screen.findByRole("dialog", { name: "Más filtros" });
    await user.click(within(panel).getByRole("radio", { name: "Derogada" }));
    // «reglamento» no está en la derogada: 0 resultados.
    expect(within(panel).getByRole("button", { name: "Ver 0 resultados" })).toBeInTheDocument();
    await user.click(within(panel).getByRole("radio", { name: "Suspendida" }));
    expect(within(panel).getByRole("button", { name: "Ver 1 resultado" })).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Limpiar" }));
    expect(within(panel).getByRole("radio", { name: "Todas" })).toBeChecked();
    expect(
      within(panel).getByRole("button", { name: `Ver ${q("reglamento").length} resultados` })
    ).toBeInTheDocument();
  });

  it("«Ver norma» abre el visor con el id de la norma", async () => {
    const { user } = mount("digesto");
    await user.click(screen.getByRole("button", { name: "Ver norma" }));
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "norma", q("reglamento")[0]!.id);
  });

  it("el título del resultado es un enlace a la norma", async () => {
    const { user } = mount("digesto");
    const destino = q("reglamento")[1]!;
    const link = screen.getByRole("link", { name: destino.titulo });
    expect(link).toHaveAttribute("href", `#/pantallas/norma/${destino.id}`);
    await user.click(link);
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "norma", destino.id);
  });

  it("«Copiar cita» pasa a «Cita copiada»", async () => {
    const { user } = mount("digesto");
    await user.click(screen.getAllByRole("button", { name: "Copiar cita" })[0]!);
    expect(screen.getByRole("button", { name: "Cita copiada" })).toBeInTheDocument();
  });

  it("el estado se explica en un tooltip", () => {
    mount("digesto");
    const estado = screen.getAllByText("Vigente", { selector: ".dg-estado" })[0]!;
    const tip = document.getElementById(estado.getAttribute("aria-describedby") ?? "");
    expect(tip).toHaveAttribute("role", "tooltip");
    expect(tip).toHaveTextContent("Rige hoy.");
  });

  it("sin accesibilidad rota", async () => {
    const { container } = mount("digesto");
    expect(await axe(container)).toHaveNoViolations();
  });
});
