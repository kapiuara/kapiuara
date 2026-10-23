import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraField } from "../inputs/KapiuaraField";
import { KapiuaraCommentComposer } from "./KapiuaraCommentComposer";

const box = () => screen.getByRole("textbox");
const submit = () => screen.getByRole("button", { name: "Comentar" });

describe("KapiuaraCommentComposer (DOM)", () => {
  it("nombre accesible y atajo descripto; el botón arranca deshabilitado", async () => {
    const { container } = renderKapiuara(<KapiuaraCommentComposer onSubmit={() => {}} />);
    expect(box()).toHaveAccessibleName("Comentario");
    expect(box()).toHaveAttribute("placeholder", "Escribe un comentario…");
    expect(box()).toHaveAccessibleDescription("Ctrl o ⌘ + Enter para enviar");
    expect(submit()).toBeDisabled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("no controlado: envía el texto recortado, limpia y deja el foco en el textarea", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapiuara(<KapiuaraCommentComposer onSubmit={onSubmit} />);
    await user.type(box(), "  Hola  ");
    expect(submit()).toBeEnabled();
    await user.click(submit());
    expect(onSubmit).toHaveBeenCalledWith("Hola");
    expect(box()).toHaveValue("");
    expect(box()).toHaveFocus();
  });

  it("onSubmit asíncrono: ocupado mientras corre, limpia al resolver y conserva el borrador si rechaza", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      let settle: { resolve: () => void; reject: (e: unknown) => void } = {
        resolve: () => {},
        reject: () => {}
      };
      const onSubmit = vi.fn(() => new Promise<void>((resolve, reject) => (settle = { resolve, reject })));
      const { user } = renderKapiuara(<KapiuaraCommentComposer onSubmit={onSubmit} />);
      await user.type(box(), "Primero");
      await user.click(submit());
      expect(submit()).toBeDisabled();
      expect(submit()).toHaveAttribute("aria-busy", "true");
      expect(box()).toHaveValue("Primero");
      await act(async () => settle.reject(new Error("Sin conexión")));
      expect(box()).toHaveValue("Primero");
      expect(submit()).toBeEnabled();
      expect(error).toHaveBeenCalled();
      await user.click(submit());
      // Lo escrito mientras el envío corre no se borra al resolver.
      await user.type(box(), " y más");
      await act(async () => settle.resolve());
      expect(box()).toHaveValue("y más");
      expect(onSubmit).toHaveBeenCalledTimes(2);
    } finally {
      error.mockRestore();
    }
  });

  it("un thenable no nativo también deja el compositor ocupado y limpia al cumplirse", async () => {
    let fulfil: () => void = () => {};
    // Thenable mínimo (no es un Promise nativo): solo `then`.
    const thenable = {
      then: (ok?: ((value: unknown) => unknown) | null) => {
        fulfil = () => ok?.(undefined);
        return thenable;
      }
    } as PromiseLike<unknown>;
    const { user } = renderKapiuara(<KapiuaraCommentComposer onSubmit={() => thenable} />);
    await user.type(box(), "Listo");
    await user.click(submit());
    expect(submit()).toHaveAttribute("aria-busy", "true");
    expect(box()).toHaveValue("Listo");
    await act(async () => fulfil());
    expect(box()).toHaveValue("");
  });

  it("Ctrl+Enter y Cmd+Enter envían; Enter solo hace salto de línea; vacío no envía", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapiuara(<KapiuaraCommentComposer onSubmit={onSubmit} />);
    await user.click(box());
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(onSubmit).not.toHaveBeenCalled();
    await user.keyboard("a{Enter}b");
    expect(box()).toHaveValue("a\nb");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(onSubmit).toHaveBeenLastCalledWith("a\nb");
    await user.keyboard("c{Meta>}{Enter}{/Meta}");
    expect(onSubmit).toHaveBeenLastCalledWith("c");
  });

  it("controlado: `value` manda, `onChange(text)` informa y no se limpia solo", async () => {
    const onSubmit = vi.fn();
    const Host = () => {
      const [text, setText] = useState("Borrador");
      return <KapiuaraCommentComposer value={text} onChange={setText} onSubmit={onSubmit} />;
    };
    const { user } = renderKapiuara(<Host />);
    await user.type(box(), "!");
    expect(box()).toHaveValue("Borrador!");
    await user.click(submit());
    expect(onSubmit).toHaveBeenCalledWith("Borrador!");
    expect(box()).toHaveValue("Borrador!");
  });

  it("`loading` y `disabled` bloquean el envío", () => {
    const onSubmit = vi.fn();
    const { rerender } = renderKapiuara(
      <KapiuaraCommentComposer defaultValue="x" loading onSubmit={onSubmit} />
    );
    expect(submit()).toBeDisabled();
    expect(submit()).toHaveAttribute("aria-busy", "true");
    fireEvent.keyDown(box(), { key: "Enter", ctrlKey: true });
    expect(onSubmit).not.toHaveBeenCalled();
    rerender(<KapiuaraCommentComposer defaultValue="x" disabled onSubmit={onSubmit} />);
    expect(submit()).toBeDisabled();
    expect(box()).toBeDisabled();
  });

  it("contrato de campo: name, onBlur, ref, invalid/required y etiqueta del KapiuaraField", async () => {
    const ref = createRef<HTMLTextAreaElement>();
    const onBlur = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraField label="Observaciones" required>
        <KapiuaraCommentComposer ref={ref} name="obs" invalid onBlur={onBlur} onSubmit={() => {}} />
      </KapiuaraField>
    );
    expect(box()).toHaveAccessibleName(/Observaciones/);
    expect(ref.current).toBe(box());
    expect(box()).toHaveAttribute("name", "obs");
    expect(box()).toHaveAttribute("aria-invalid", "true");
    expect(box()).toHaveAttribute("aria-required", "true");
    await user.click(box());
    await user.tab();
    expect(onBlur).toHaveBeenCalled();
  });

  it("labels por prop y className/style al contenedor", () => {
    renderKapiuara(
      <KapiuaraCommentComposer
        onSubmit={() => {}}
        labels={{ submit: "Enviar", label: "Respuesta" }}
        className="extra"
        style={{ marginTop: 3 }}
      />
    );
    expect(screen.getByRole("button", { name: "Enviar" })).toBeInTheDocument();
    expect(box()).toHaveAccessibleName("Respuesta");
    const root = box().closest(".kapiuara-composer");
    expect(root).toHaveClass("extra");
    expect(root).toHaveStyle({ marginTop: "3px" });
  });
});
