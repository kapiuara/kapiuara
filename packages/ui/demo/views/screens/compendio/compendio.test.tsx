import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { axe } from "../../../../src/test/axe";
import { renderKapi } from "../../../../src/test/renderKapi";
import { renderScreen } from "../index";
import {
  FILTROS_VACIOS,
  buscar,
  citaCompleta,
  citaCorta,
  contadorPoliticas,
  ejemplosDeBusqueda,
  paramBusqueda,
  ultimasPublicadas
} from "./compendioLogic";
import { POLITICAS, POLITICA_VISOR_ID, getPolitica } from "./mock";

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

const q = (texto: string) => buscar(POLITICAS, { ...FILTROS_VACIOS, q: texto });
const contador = () => screen.getByText(/políticas? encontradas?$/);

// Recorre las dos pantallas del Compendio clic a clic: un flujo roto del demo pone `pnpm check` en rojo.
describe("Compendio · buscador (demo, DOM)", () => {
  beforeEach(() => ctx.go.mockClear());

  it("arranca con una búsqueda precargada y sus resultados", () => {
    const { container } = mount("compendio");
    const caja = screen.getByRole("textbox", { name: "Buscar políticas" });
    expect(caja).toHaveAttribute("placeholder", "Buscar por tema, número o texto");
    expect(caja).toHaveValue("reglamento");
    expect(contador()).toHaveTextContent(contadorPoliticas(q("reglamento").length));
    expect(contador()).toHaveAttribute("aria-live", "polite");
    // Un artículo por resultado; el primero es la mejor coincidencia.
    expect(screen.getAllByRole("article")).toHaveLength(q("reglamento").length);
    expect(screen.getByText("Mejor coincidencia", { selector: "span" })).toBeInTheDocument();
    // La cita va en monoespaciada (un <code> con la clase del demo).
    expect(container.querySelector("article code")).toHaveClass("dg-cita");
  });

  it("los tabs por tipo llevan su contador, y elegir uno filtra", async () => {
    const { user } = mount("compendio");
    const todo = screen.getByRole("tab", { name: /^Todo/ });
    expect(todo).toHaveTextContent(String(q("reglamento").length));
    expect(todo).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("tab", { name: /^Resolución/ }));
    const resoluciones = q("reglamento").filter((n) => n.tipo === "Resolución").length;
    expect(contador()).toHaveTextContent(contadorPoliticas(resoluciones));
    expect(screen.getByRole("tab", { name: /^Resolución/ })).toHaveAttribute("aria-selected", "true");
  });

  it("filtrar por una faceta cambia el contador, y una opción con cantidad N deja N resultados", async () => {
    const { user } = mount("compendio");
    const vigentes = q("reglamento").filter((n) => n.vigencia === "vigente").length;
    const opcion = screen.getByRole("button", { name: /^Solo vigentes/ });
    expect(opcion).toHaveTextContent(String(vigentes));
    expect(opcion).toHaveAttribute("aria-pressed", "false");
    await user.click(opcion);
    expect(contador()).toHaveTextContent(contadorPoliticas(vigentes));
    expect(screen.getByRole("button", { name: /^Solo vigentes/ })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Desde 2026" }));
    expect(screen.getByRole("button", { name: "Desde 2026" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: /^Gerencia/ }));
    // Vigentes y de Gerencia y desde 2026 y que hablen de «reglamento»: no hay ninguna.
    expect(contador()).toHaveTextContent("0 políticas encontradas");
  });

  it("buscar otro texto actualiza los resultados; 1 resultado va en singular", async () => {
    const { user } = mount("compendio");
    const caja = screen.getByRole("textbox", { name: "Buscar políticas" });
    await user.clear(caja);
    await user.type(caja, "ord 504/2023");
    // Escribir no busca: hace falta enviar.
    expect(contador()).toHaveTextContent(contadorPoliticas(q("reglamento").length));
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    expect(contador()).toHaveTextContent("1 política encontrada");
    expect(screen.getByText(citaCorta(getPolitica("ord-504-2023")!))).toBeInTheDocument();
  });

  it("sin resultados: el título nombra la búsqueda y ofrece las cuatro sugerencias", async () => {
    const { user } = mount("compendio");
    const caja = screen.getByRole("textbox", { name: "Buscar políticas" });
    await user.clear(caja);
    await user.type(caja, "xyzzy{Enter}");
    expect(contador()).toHaveTextContent("0 políticas encontradas");
    expect(screen.getByText("No se encontraron políticas para «xyzzy»")).toBeInTheDocument();
    for (const s of [
      "Revise la ortografía de las palabras.",
      "Use menos palabras o palabras más generales.",
      "Quite alguno de los filtros aplicados.",
      "Si busca una política por número, pruebe con el tipo y el año: «ord 504/2023»."
    ]) {
      expect(screen.getByText(s)).toBeInTheDocument();
    }
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("«Más filtros» aplica todos los cambios juntos al cerrar", async () => {
    const { user } = mount("compendio");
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
    expect(contador()).toHaveTextContent(contadorPoliticas(antes));
    await user.click(within(panel).getByRole("button", { name: `Ver ${esperados} resultados` }));
    expect(contador()).toHaveTextContent(contadorPoliticas(esperados));
    expect(screen.getByRole("tab", { name: /^Resolución/ })).toHaveAttribute("aria-selected", "true");
  });

  it("«Limpiar» vacía el borrador y «Ver 1 resultado» va en singular", async () => {
    const { user } = mount("compendio");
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

  it("«Ver política» abre el visor con el id de la política", async () => {
    const { user } = mount("compendio");
    await user.click(screen.getByRole("button", { name: "Ver política" }));
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "politica", q("reglamento")[0]!.id);
  });

  it("el título del resultado es un enlace a la política", async () => {
    const { user } = mount("compendio");
    const destino = q("reglamento")[1]!;
    const link = screen.getByRole("link", { name: destino.titulo });
    expect(link).toHaveAttribute("href", `#/pantallas/politica/${destino.id}`);
    await user.click(link);
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "politica", destino.id);
  });

  it("«Copiar cita» pasa a «Cita copiada»", async () => {
    const { user } = mount("compendio");
    await user.click(screen.getAllByRole("button", { name: "Copiar cita" })[0]!);
    expect(screen.getByRole("button", { name: "Cita copiada" })).toBeInTheDocument();
  });

  it("el estado se explica en un tooltip", () => {
    mount("compendio");
    const estado = screen.getAllByText("Vigente", { selector: ".dg-estado" })[0]!;
    const tip = document.getElementById(estado.getAttribute("aria-describedby") ?? "");
    expect(tip).toHaveAttribute("role", "tooltip");
    expect(tip).toHaveTextContent("Rige hoy.");
  });

  it("sin accesibilidad rota", async () => {
    const { container } = mount("compendio");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Compendio · política (demo, DOM)", () => {
  beforeEach(() => ctx.go.mockClear());

  const política = getPolitica(POLITICA_VISOR_ID)!;

  it("sin id abre la política de ejemplo con su cita, título y estado", () => {
    mount("politica");
    expect(screen.getByRole("heading", { level: 1, name: política.titulo })).toBeInTheDocument();
    expect(screen.getByText(citaCorta(política), { selector: "code" })).toBeInTheDocument();
    expect(screen.getByText("Modificada", { selector: ".dg-estado" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Se enmascararon 2 datos personales en el texto mostrado. El documento original no se modifica."
      )
    ).toBeInTheDocument();
  });

  it("con un id abre esa política, y un id inexistente cae en la de ejemplo", () => {
    const { unmount } = mount("politica", "res-10-2025");
    expect(
      screen.getByRole("heading", { level: 1, name: getPolitica("res-10-2025")!.titulo })
    ).toBeInTheDocument();
    unmount();
    mount("politica", "no-existe");
    expect(screen.getByRole("heading", { level: 1, name: política.titulo })).toBeInTheDocument();
  });

  it("los metadatos salen con las etiquetas pedidas y en ese orden", () => {
    mount("politica");
    const lista = screen.getByText("Tipo", { selector: "dt" }).closest("dl")!;
    expect(
      within(lista)
        .getAllByRole("term")
        .map((t) => t.textContent)
    ).toEqual(["Tipo", "Emitida por", "Unidad", "Fecha", "Publicada", "Temas"]);
    expect(within(lista).getByText("12/03/2026")).toBeInTheDocument();
    expect(within(lista).getByText("15/03/2026")).toBeInTheDocument();
  });

  it("firma, relaciones (como enlaces) e historial", async () => {
    const { user } = mount("politica");
    expect(screen.getByText("Firma digital válida · cubre el documento completo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver verificación" })).toBeInTheDocument();
    const rel = screen.getByRole("heading", { name: "Relaciones" }).closest("section")!;
    expect(within(rel).getByText("Reglamenta a")).toBeInTheDocument();
    expect(within(rel).getByText("Modificada por")).toBeInTheDocument();
    expect(within(rel).getAllByRole("link")).toHaveLength(3);
    await user.click(within(rel).getByRole("link", { name: "Resolución CS N° 301/26" }));
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "politica", "res-301-2026");
    expect(within(rel).getByRole("button", { name: "Ver todas las relaciones" })).toBeInTheDocument();
    const hist = screen.getByRole("heading", { name: "Historial" }).closest("section")!;
    expect(
      within(hist)
        .getAllByRole("listitem")
        .map((li) => li.textContent)
    ).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Suscripta"),
        expect.stringContaining("Estado actual: Modificada")
      ])
    );
    expect(within(hist).getByRole("button", { name: "Ver versiones y texto a fecha" })).toBeInTheDocument();
  });

  it("una política sin relaciones lo dice", () => {
    mount("politica", "disp-5-2025");
    expect(screen.getByText("No se registran relaciones confirmadas.")).toBeInTheDocument();
  });

  it("pasa de página y se frena en los extremos", async () => {
    const { user } = mount("politica");
    const anterior = screen.getByRole("button", { name: "Página anterior" });
    const siguiente = screen.getByRole("button", { name: "Página siguiente" });
    expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();
    // `aria-disabled`, no `disabled`: sigue enfocable e ignora la activación, así el foco no se
    // cae al body en el extremo. Por eso el click tiene que llegar y no hacer nada.
    expect(anterior).toHaveAttribute("aria-disabled", "true");
    expect(anterior).not.toBeDisabled();
    await user.click(anterior);
    expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();
    anterior.focus();
    expect(anterior).toHaveFocus();
    await user.click(siguiente);
    expect(screen.getByText("Página 2 de 3")).toBeInTheDocument();
    await user.click(siguiente);
    expect(screen.getByText("Página 3 de 3")).toBeInTheDocument();
    expect(siguiente).toHaveAttribute("aria-disabled", "true");
    await user.click(siguiente);
    expect(screen.getByText("Página 3 de 3")).toBeInTheDocument();
    await user.click(anterior);
    expect(screen.getByText("Página 2 de 3")).toBeInTheDocument();
  });

  it("el zoom agranda la hoja de verdad y va de 50% a 300% de a 25%", async () => {
    const { user, container } = mount("politica");
    const hoja = () => container.querySelector<HTMLElement>(".dg-hoja")!;
    const acercar = screen.getByRole("button", { name: "Acercar" });
    const alejar = screen.getByRole("button", { name: "Alejar" });
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(hoja().style.getPropertyValue("--dg-zoom")).toBe("1");
    await user.click(acercar);
    expect(screen.getByText("125%")).toBeInTheDocument();
    expect(hoja().style.getPropertyValue("--dg-zoom")).toBe("1.25");
    for (let i = 0; i < 7; i += 1) await user.click(acercar);
    expect(screen.getByText("300%")).toBeInTheDocument();
    expect(acercar).toHaveAttribute("aria-disabled", "true");
    for (let i = 0; i < 10; i += 1) await user.click(alejar);
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(alejar).toHaveAttribute("aria-disabled", "true");
    expect(acercar).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("button", { name: "Pantalla completa" })).toBeInTheDocument();
  });

  it("la hoja de la Resolución 10/2025 muestra el texto del documento de ejemplo", () => {
    mount("politica", "res-10-2025");
    expect(screen.getByText("RESOLUCIÓN 10/2025")).toBeInTheDocument();
    expect(
      screen.getByText("VISTO la Ordenanza Nº 1/2024, y CONSIDERANDO que es necesario actualizar los montos,")
    ).toBeInTheDocument();
  });

  it("«Citar» abre el modal con las tres formas y cada «Copiar» pasa a «Copiado»", async () => {
    const { user } = mount("politica");
    await user.click(screen.getByRole("button", { name: "Citar" }));
    const modal = await screen.findByRole("dialog", { name: "Citar y compartir" });
    expect(within(modal).getByLabelText("Cita corta")).toHaveValue("Resolución CS N° 285/26");
    expect(within(modal).getByLabelText("Cita completa")).toHaveValue(citaCompleta(política));
    expect(citaCompleta(política)).toBe(
      "Resolución N° 285/26, del Directorio, Universidad Católica del Uruguay, 15 de marzo de 2026"
    );
    expect((within(modal).getByLabelText("Enlace permanente") as HTMLInputElement).value).toContain(
      política.id
    );
    expect(within(modal).getByRole("link", { name: "Compartir por correo" })).toHaveAttribute(
      "href",
      expect.stringMatching(/^mailto:/)
    );
    await user.click(within(modal).getByRole("button", { name: "Copiar cita completa" }));
    expect(within(modal).getByRole("button", { name: "Copiado: cita completa" })).toBeInTheDocument();
  });

  it("«Descargar PDF», «Ver texto» y «Citar» están, y las acciones sin archivo avisan que son de demo", async () => {
    const { user } = mount("politica");
    expect(screen.getByRole("button", { name: "Descargar PDF" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver texto" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Descargar PDF" }));
    expect(await screen.findByText(/no está conectado a ningún archivo/)).toBeInTheDocument();
  });

  it("sin accesibilidad rota", async () => {
    const { container } = mount("politica");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Compendio · portada (demo, DOM)", () => {
  beforeEach(() => ctx.go.mockClear());

  it("muestra título, buscador, ejemplos, chips y las últimas publicadas en orden", () => {
    mount("compendio-inicio");
    expect(screen.getByRole("heading", { level: 1, name: "Compendio normativo" })).toBeInTheDocument();
    expect(screen.getByText("Compilación, vigencia y búsqueda de normativa")).toBeInTheDocument();
    const caja = screen.getByRole("textbox", { name: "Buscar políticas" });
    expect(caja).toHaveAttribute("placeholder", "Buscar por tema, número o texto");
    expect(caja).toHaveValue("");
    expect(screen.getByText(/^Por ejemplo:/)).toBeInTheDocument();
    const [reciente] = ultimasPublicadas(POLITICAS, 1);
    const ejemplos = ejemplosDeBusqueda(POLITICAS);
    for (const e of ejemplos) expect(screen.getByRole("link", { name: e })).toBeInTheDocument();
    expect(ejemplos[2]).toBe(citaCorta(reciente!));
    const chips = within(screen.getByRole("navigation", { name: "Tipos de política" })).getAllByRole("link");
    expect(chips.map((c) => c.textContent)).toEqual(["Ordenanza", "Resolución", "Disposición"]);
    expect(screen.getByRole("heading", { level: 2, name: "Últimas publicadas" })).toBeInTheDocument();
    const filas = within(screen.getByRole("region", { name: "Últimas publicadas" })).getAllByRole("listitem");
    expect(filas).toHaveLength(ultimasPublicadas(POLITICAS).length);
    expect(filas[0]).toHaveTextContent(citaCorta(reciente!));
    expect(filas[0]!.querySelector("code")).toHaveClass("dg-cita");
  });

  it("escribir y enviar lleva al buscador con lo escrito", async () => {
    const { user } = mount("compendio-inicio");
    await user.type(screen.getByRole("textbox", { name: "Buscar políticas" }), "becas");
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "compendio", paramBusqueda({ q: "becas" }));
  });

  it("Enter también envía", async () => {
    const { user } = mount("compendio-inicio");
    await user.type(screen.getByRole("textbox", { name: "Buscar políticas" }), "ord 504/2023{Enter}");
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "compendio", paramBusqueda({ q: "ord 504/2023" }));
  });

  it("un ejemplo busca ese término", async () => {
    const { user } = mount("compendio-inicio");
    await user.click(screen.getByRole("link", { name: "becas" }));
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "compendio", "q=becas");
  });

  it("un chip de tipo lleva al buscador filtrado por ese tipo, sin texto", async () => {
    const { user } = mount("compendio-inicio");
    await user.click(screen.getByRole("link", { name: "Resolución" }));
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "compendio", "tipo=Resoluci%C3%B3n");
  });

  it("entrar a una de las últimas publicadas abre su política", async () => {
    const { user } = mount("compendio-inicio");
    const [reciente] = ultimasPublicadas(POLITICAS, 1);
    await user.click(screen.getByRole("link", { name: reciente!.titulo }));
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "politica", reciente!.id);
  });

  it("el buscador que recibe la búsqueda de la portada arranca con ella", () => {
    mount("compendio", paramBusqueda({ tipo: "Resolución" }));
    expect(screen.getByRole("textbox", { name: "Buscar políticas" })).toHaveValue("");
    expect(screen.getByRole("tab", { name: /^Resolución/ })).toHaveAttribute("aria-selected", "true");
    const resoluciones = POLITICAS.filter((n) => n.tipo === "Resolución").length;
    expect(contador()).toHaveTextContent(contadorPoliticas(resoluciones));
  });

  it("el panel ofrece las tres pantallas con la activa marcada", () => {
    mount("compendio-inicio");
    expect(screen.getByRole("button", { name: "Portada" })).toHaveAttribute("aria-current");
    expect(screen.getByRole("button", { name: "Buscar políticas" })).not.toHaveAttribute("aria-current");
  });

  it("sin accesibilidad rota", async () => {
    const { container } = mount("compendio-inicio");
    expect(await axe(container)).toHaveNoViolations();
  });
});
