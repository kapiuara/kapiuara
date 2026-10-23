import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraCanvasForm } from "./KapiuaraCanvasForm";

const deferred = () => {
  let resolve: () => void = () => {};
  let reject: (e: unknown) => void = () => {};
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("KapiuaraCanvasForm (DOM)", () => {
  it("es un dialog nombrado con el form en el cuerpo; Guardar envía el form vía el atributo form", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraCanvasForm open title="Nuevo alumno" onClose={() => {}} onSubmit={onSubmit}>
        <input aria-label="Nombre" name="nombre" />
      </KapiuaraCanvasForm>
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
    const { user } = renderKapiuara(
      <KapiuaraCanvasForm open title="Nuevo" onClose={() => {}} onSubmit={onSubmit}>
        <input aria-label="Nombre" />
      </KapiuaraCanvasForm>
    );
    await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Ana{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("mientras guarda: footer deshabilitado, aria-busy, sin reenvíos ni cierres por Escape", async () => {
    const pending = deferred();
    const onSubmit = vi.fn(() => pending.promise);
    const onClose = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraCanvasForm open title="Nuevo" onClose={onClose} onSubmit={onSubmit}>
        <input aria-label="Nombre" />
      </KapiuaraCanvasForm>
    );
    const input = screen.getByRole("textbox", { name: "Nombre" });
    await user.type(input, "{Enter}");
    const save = screen.getByRole("button", { name: "Guardar" });
    expect(save).toBeDisabled();
    expect(save).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    await user.type(input, "{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    pending.resolve();
    await waitFor(() => expect(save).not.toBeDisabled());
    expect(save).toHaveAttribute("aria-busy", "false");
  });

  it("un rechazo va a onError y libera el footer", async () => {
    const pending = deferred();
    const onError = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraCanvasForm
        open
        title="Nuevo"
        onClose={() => {}}
        onSubmit={() => pending.promise}
        onError={onError}
      >
        <input aria-label="Nombre" />
      </KapiuaraCanvasForm>
    );
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    pending.reject(new Error("falló"));
    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "falló" })));
    expect(screen.getByRole("button", { name: "Guardar" })).not.toBeDisabled();
  });

  it("Cancelar y Escape piden cierre; submitDisabled deshabilita Guardar", async () => {
    const onClose = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraCanvasForm
        open
        title="Nuevo"
        onClose={onClose}
        onSubmit={() => {}}
        submitDisabled
        submitLabel="Crear"
        cancelLabel="Volver"
      >
        <input aria-label="Nombre" />
      </KapiuaraCanvasForm>
    );
    expect(screen.getByRole("button", { name: "Crear" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Volver" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    screen.getByRole("textbox", { name: "Nombre" }).focus();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(
      <KapiuaraCanvasForm open title="Nuevo alumno" onClose={() => {}} onSubmit={() => {}}>
        <input aria-label="Nombre" />
      </KapiuaraCanvasForm>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
