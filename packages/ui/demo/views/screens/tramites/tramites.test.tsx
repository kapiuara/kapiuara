import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within, act } from "@testing-library/react";
import { CapyDialogHost } from "@capy/ui";
import { renderSuave } from "../../../../src/test/renderSuave";
import { renderScreen } from "../index";

const ctx = { go: vi.fn(), railToggle: null };
const mount = (section: string, param = "") => {
  const s = renderScreen(section, param, ctx);
  return renderSuave(
    <>
      {s.panel}
      {s.content}
      {s.overlays}
      <CapyDialogHost />
    </>
  );
};

// Recorre las pantallas de Trámites clic a clic: un flujo roto del demo pone `pnpm check` en rojo.
describe("Trámites (demo, DOM)", () => {
  it("mi trabajo", async () => {
    const { user } = mount("tramites-inicio");
    expect(screen.getByText("Hola, Nicolás")).toBeInTheDocument();
    await user.keyboard("/");
    expect(screen.getByLabelText("Buscar en mi trabajo")).toHaveFocus();
    await user.click(screen.getByRole("radio", { name: /Demorados/ }));
    await user.click(screen.getAllByRole("button", { name: "Abrir" })[0]!);
    expect(ctx.go).toHaveBeenCalledWith("pantallas", "tramite", expect.any(String));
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
    await user.click(screen.getAllByRole("button", { name: "Cancelar" })[0]!);
    await user.click(screen.getAllByRole("button", { name: /Nuevo trámite/ }).at(-1)!);
    expect(await screen.findByRole("radiogroup", { name: "Tipo de trámite" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("Elige un tipo");
    await user.click(screen.getByRole("radio", { name: /Licencia de Docente/ }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByText(/Tipo de licencia/)).toBeInTheDocument();
  });

  it("alta completa de un certificado", async () => {
    const { user } = mount("tramites", "nuevo");
    await user.click(await screen.findByRole("radio", { name: /Certificado de Alumno Regular/ }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    await user.click(screen.getByRole("combobox", { name: /Alumno/ }));
    await user.keyboard("Sosa");
    await user.click(await screen.findByRole("option", { name: /Sosa, Bautista/ }, { timeout: 3000 }));
    await user.click(screen.getByRole("combobox", { name: /Motivo/ }));
    await user.click(screen.getByRole("option", { name: "Beca" }));
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    await user.click(screen.getByRole("combobox", { name: /Área de destino/ }));
    await user.click(screen.getByRole("option", { name: "Bedelía" }));
    ctx.go.mockClear();
    await user.click(screen.getByRole("button", { name: "Crear trámite" }));
    await waitFor(
      () => expect(ctx.go).toHaveBeenCalledWith("pantallas", "tramite", expect.stringMatching(/^cert-2026-/)),
      { timeout: 3000 }
    );
  }, 15000);

  it("error + reintentar", async () => {
    const { setSimulateError } = await import("./store");
    act(() => setSimulateError(true));
    const { user } = mount("tramites");
    expect(screen.getByText("No pudimos cargar los trámites")).toBeInTheDocument();
    act(() => setSimulateError(false));
    expect(await screen.findByRole("heading", { name: "Todos los trámites" })).toBeInTheDocument();
    void user;
  });

  it("detalle: transición falla una vez y luego aplica", async () => {
    const { TRAMITES_SEED, transicionesDe } = await import("../../mock/tramites");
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
    await user.click(screen.getAllByRole("button", { name: /^Ver / })[0]!);
    await user.click(screen.getByRole("tab", { name: /Firmas/ }));
  }, 15000);
});
