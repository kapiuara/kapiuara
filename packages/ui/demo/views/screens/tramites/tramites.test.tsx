import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within, act } from "@testing-library/react";
import { KapiDialogHost } from "@kapiuara/ui";
import { renderKapi } from "../../../../src/test/renderKapi";
import { renderScreen } from "../index";
import { TRAMITES_SEED, transicionesDe } from "../../mock/tramites";
import { resetTramitesStore, setFailNextRequest, setSimulateError } from "./store";

const ctx = { go: vi.fn(), demoChrome: null };
const mount = (section: string, param = "") => {
  const s = renderScreen(section, param, ctx);
  return renderKapi(
    <>
      {s.panel}
      {s.content}
      {s.overlays}
      <KapiDialogHost />
    </>
  );
};

// Recorre las pantallas de Trámites clic a clic: un flujo roto del demo pone `pnpm check` en rojo.
describe("Trámites (demo, DOM)", () => {
  // El store es de módulo: cada test arranca de la semilla, sin depender del orden.
  beforeEach(() => {
    act(() => resetTramitesStore());
    ctx.go.mockClear();
  });

  it("mi trabajo", async () => {
    const { user } = mount("tramites-inicio");
    expect(screen.getByText("Hola, Nicolás")).toBeInTheDocument();
    await user.keyboard("/");
    expect(screen.getByLabelText("Buscar en mi trabajo")).toHaveFocus();
    await user.click(screen.getByRole("radio", { name: /Demorados/ }));
    await user.click(screen.getAllByRole("button", { name: "Abrir" })[0]!);
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "tramite", expect.any(String));
  });

  it("listado: el menú de la cabecera selecciona los trámites por estado", async () => {
    const { user } = mount("tramites");
    expect(screen.queryByRole("button", { name: "Cambiar estado" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Seleccionar por condición" }));
    const item = screen.getByRole("menuitem", { name: /^Presentada \(\d+\)$/ });
    expect(item).not.toHaveAttribute("aria-disabled", "true");
    await user.click(item);
    const checked = screen.getAllByRole("checkbox").filter((c) => (c as HTMLInputElement).checked);
    expect(checked.length).toBeGreaterThan(0);
    // La barra de acciones masivas aparece recién cuando hay algo seleccionado.
    expect(await screen.findByRole("button", { name: "Cambiar estado" })).toBeInTheDocument();
  });

  it("listado + bulk + nuevo", async () => {
    const { user } = mount("tramites");
    expect(screen.getByRole("heading", { name: "Todos los trámites" })).toBeInTheDocument();
    const boxes = screen.getAllByRole("checkbox");
    await user.click(boxes[1]!);
    await user.click(boxes[2]!);
    await user.click(screen.getByRole("button", { name: "Cambiar estado" }));
    expect(await screen.findByText("2 trámites seleccionados")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Aplicar" }));
    // Sin estado destino: el campo obligatorio muestra su error y no se aplica nada.
    expect(screen.getByText("Elige el nuevo estado")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Cancelar" })[0]!);
    await user.click(screen.getAllByRole("button", { name: /Nuevo trámite/ }).at(-1)!);
    expect(await screen.findByRole("radiogroup", { name: "Tipo de trámite" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("Elige un tipo");
    await user.click(screen.getByRole("radio", { name: /Licencia de Responsable/ }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByText(/Tipo de licencia/)).toBeInTheDocument();
  });

  it("orden por actualizado (desc) y CSV con todos los trámites filtrados, no solo la página", async () => {
    const create = vi.fn((_blob: Blob) => "blob:fake/tramites");
    const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
    URL.createObjectURL = create as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    try {
      const { user } = mount("tramites");
      const newest = [...TRAMITES_SEED].sort((a, b) => b.actualizado.getTime() - a.actualizado.getTime())[0]!;
      const firstRow = screen.getAllByRole("row")[1]!;
      expect(firstRow).toHaveTextContent(newest.numero);
      await user.click(screen.getByRole("button", { name: "Exportar CSV" }));
      const text = new TextDecoder().decode(await create.mock.calls[0]![0].arrayBuffer());
      const lines = text.split("\r\n");
      // Encabezado + todos los trámites de la semilla (la tabla muestra solo la primera página).
      expect(lines).toHaveLength(1 + TRAMITES_SEED.length);
      expect(lines[1]).toContain(newest.numero);
    } finally {
      click.mockRestore();
      URL.createObjectURL = original.create;
      URL.revokeObjectURL = original.revoke;
    }
  });

  it("alta completa de un certificado", async () => {
    const { user } = mount("tramites", "nuevo");
    await user.click(await screen.findByRole("radio", { name: /Certificado de Participante Regular/ }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    await user.click(screen.getByRole("combobox", { name: /Participante/ }));
    await user.keyboard("Sosa");
    await user.click(await screen.findByRole("option", { name: /Sosa, Bautista/ }, { timeout: 3000 }));
    await user.click(screen.getByRole("combobox", { name: /Motivo/ }));
    await user.click(screen.getByRole("option", { name: "Beca" }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    await user.click(screen.getByRole("combobox", { name: /Área de destino/ }));
    await user.click(screen.getByRole("option", { name: "Administración" }));
    await user.click(screen.getByRole("button", { name: "Crear trámite" }));
    // El alta se queda en el listado; el toast de éxito ofrece abrir el trámite creado.
    const ver = await screen.findByRole("button", { name: "Ver trámite" }, { timeout: 3000 });
    expect(ctx.go).not.toHaveBeenCalledWith("pantallas", "tramite", expect.anything());
    await user.click(ver);
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "tramite", expect.stringMatching(/^cert-2026-/));
  }, 15000);

  it("error + reintentar", async () => {
    act(() => setSimulateError(true));
    const { user } = mount("tramites");
    expect(screen.getByText("No pudimos cargar los trámites")).toBeInTheDocument();
    act(() => setSimulateError(false));
    expect(await screen.findByRole("heading", { name: "Todos los trámites" })).toBeInTheDocument();
    void user;
  });

  it("detalle: transición falla una vez y luego aplica", async () => {
    act(() => setFailNextRequest(true));
    const t = TRAMITES_SEED.find((x) => transicionesDe(x).some((tr) => !tr.motivo))!;
    const tr = transicionesDe(t).find((x) => !x.motivo)!;
    const { user } = mount("tramite", t.id);
    expect(screen.getAllByText(t.asunto).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: tr.label }));
    const dialog = await screen.findByRole("dialog", { name: new RegExp(tr.label.replace(/[()]/g, ".")) });
    await user.click(within(dialog).getByRole("button", { name: tr.label }));
    await waitFor(() => expect(within(dialog).getByRole("alert")).toBeInTheDocument(), { timeout: 3000 });
    await user.click(within(dialog).getByRole("button", { name: tr.label }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /¿/ })).toBeNull(), { timeout: 3000 });
    await user.click(screen.getByRole("tab", { name: /Actividad/ }));
    await user.type(screen.getByLabelText("Nuevo comentario"), "Hola");
    await user.click(screen.getByRole("button", { name: "Comentar" }));
    expect(screen.getByText("Hola")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /Documentos/ }));
    const adjunto = t.adjuntos[0]!;
    await user.click(screen.getByRole("button", { name: `Ver ${adjunto.nombre}` }));
    const preview = await screen.findByRole("dialog", { name: adjunto.nombre });
    expect(within(preview).getByRole("img", { name: adjunto.nombre })).toBeInTheDocument();
  }, 15000);

  it("firmas: se listan y un rechazo las deja sin firmar", async () => {
    act(() => setFailNextRequest(false));
    const t = TRAMITES_SEED.find(
      (x) => x.tipo === "CERT" && x.estado === "pendiente" && x.firmas.length > 0
    )!;
    const { user } = mount("tramite", t.id);
    await user.click(screen.getByRole("tab", { name: /Firmas/ }));
    const firmas = within(screen.getByRole("tabpanel", { name: /Firmas/ }));
    for (const f of t.firmas) expect(firmas.getByText(f.firmante)).toBeInTheDocument();
    expect(firmas.getAllByText("Pendiente")).toHaveLength(t.firmas.length);

    await user.click(screen.getByRole("button", { name: "Rechazar" }));
    const motivo = await screen.findByRole("dialog", { name: /Rechazar/ });
    await user.type(within(motivo).getByLabelText(/Motivo/), "Falta el DNI");
    await user.click(within(motivo).getByRole("button", { name: "Continuar" }));
    const confirm = await screen.findByRole("dialog", { name: /¿Rechazar\?/ });
    await user.click(within(confirm).getByRole("button", { name: "Rechazar" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /¿Rechazar/ })).toBeNull(), {
      timeout: 3000
    });

    const after = within(screen.getByRole("tabpanel", { name: /Firmas/ }));
    expect(after.getAllByText("Pendiente")).toHaveLength(t.firmas.length);
    expect(after.queryByText("Firmada")).toBeNull();
  }, 15000);
});
