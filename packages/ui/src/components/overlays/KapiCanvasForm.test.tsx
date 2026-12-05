import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCanvasForm } from "./KapiCanvasForm";

const deferred = () => {
  let resolve: () => void = () => {};
  let reject: (e: unknown) => void = () => {};
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("KapiCanvasForm (DOM)", () => {
  it("es un dialog nombrado con el form en el cuerpo; Guardar envía el form vía el atributo form", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapi(
      <KapiCanvasForm open title="Nuevo alumno" onClose={() => {}} onSubmit={onSubmit}>
        <input aria-label="Nombre" name="nombre" />
      </KapiCanvasForm>
    );
    expect(screen.getByRole("dialog", { name: "Nuevo alumno" })).toBeInTheDocument();
    const save = screen.getByRole("button", { name: "Guardar" });
    const form = screen.getByRole("textbox", { name: "Nombre" }).closest("form")!;
    expect(save).toHaveAttribute("form", form.id);
    await user.click(save);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("Enter en un campo envía", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapi(
      <KapiCanvasForm open title="Nuevo" onClose={() => {}} onSubmit={onSubmit}>
        <input aria-label="Nombre" />
      </KapiCanvasForm>
    );
    await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Ana{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("mientras guarda: footer deshabilitado, aria-busy, sin reenvíos ni cierres por Escape", async () => {
    const pending = deferred();
    const onSubmit = vi.fn(() => pending.promise);
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiCanvasForm open title="Nuevo" onClose={onClose} onSubmit={onSubmit}>
        <input aria-label="Nombre" />
      </KapiCanvasForm>
    );
    const input = screen.getByRole("textbox", { name: "Nombre" });
    await user.type(input, "{Enter}");
    const save = screen.getByRole("button", { name: "Guardar" });
    expect(save).toHaveAttribute("aria-disabled", "true");
    expect(save).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    await user.type(input, "{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    pending.resolve();
    await waitFor(() => expect(save).not.toHaveAttribute("aria-disabled"));
    expect(save).not.toHaveAttribute("aria-busy");
  });

  it("un rechazo va a onError y libera el footer", async () => {
    const pending = deferred();
    const onError = vi.fn();
    const { user } = renderKapi(
      <KapiCanvasForm
        open
        title="Nuevo"
        onClose={() => {}}
        onSubmit={() => pending.promise}
        onError={onError}
      >
        <input aria-label="Nombre" />
      </KapiCanvasForm>
    );
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    pending.reject(new Error("falló"));
    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "falló" })));
    expect(screen.getByRole("button", { name: "Guardar" })).not.toBeDisabled();
  });

  it("Cancelar y Escape piden cierre; submitDisabled deshabilita Guardar", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiCanvasForm
        open
        title="Nuevo"
        onClose={onClose}
        onSubmit={() => {}}
        submitDisabled
        submitLabel="Crear"
        cancelLabel="Volver"
      >
        <input aria-label="Nombre" />
      </KapiCanvasForm>
    );
    expect(screen.getByRole("button", { name: "Crear" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Volver" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    screen.getByRole("textbox", { name: "Nombre" }).focus();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("dismissible={false}: sólo Cancelar cierra (sin X ni Escape)", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiCanvasForm open title="Nuevo" dismissible={false} onClose={onClose} onSubmit={() => {}}>
        <input aria-label="Nombre" />
      </KapiCanvasForm>
    );
    expect(screen.queryByRole("button", { name: "Cerrar" })).not.toBeInTheDocument();
    screen.getByRole("textbox", { name: "Nombre" }).focus();
    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("cada camino de cierre reporta su razón, no un Escape genérico", async () => {
    // El `requestClose` interno recibía la razón de abajo y la tiraba, así que la X, el fondo y el
    // botón Cancelar llegaban como `escape`. Justo acá importa: es el overlay del formulario sucio,
    // donde `cancel`/`close-button` (deliberado) decide si se pregunta y `escape` puede ser un
    // accidente. Los tres caminos se miran por separado porque el bug los colapsaba a uno.
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiCanvasForm open title="Nuevo" onClose={onClose} onSubmit={() => {}}>
        <input aria-label="Nombre" />
      </KapiCanvasForm>
    );

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenLastCalledWith("cancel");

    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenLastCalledWith("close-button");

    screen.getByRole("textbox", { name: "Nombre" }).focus();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenLastCalledWith("escape");
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { container } = renderKapi(
      <KapiCanvasForm open title="Nuevo alumno" onClose={() => {}} onSubmit={() => {}}>
        <input aria-label="Nombre" />
      </KapiCanvasForm>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
