import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiField } from "../inputs/KapiField";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { DEFAULT_COMPOSER_LABELS, KapiComposer } from "./KapiComposer";

const box = () => screen.getByRole("textbox");
const send = () => screen.getByRole("button", { name: "Enviar" });

describe("KapiComposer (DOM)", () => {
  it("nombre accesible, atajo como descripción y botón de envío deshabilitado sin texto", () => {
    renderKapi(<KapiComposer onSubmit={() => {}} />);
    expect(box()).toHaveAccessibleName("Mensaje");
    expect(box()).toHaveAttribute("placeholder", "Escribe un mensaje…");
    expect(box()).toHaveAccessibleDescription(DEFAULT_COMPOSER_LABELS.shortcut);
    expect(send()).toBeDisabled();
    // La pista no se dibuja: es sólo para lectores de pantalla.
    expect(screen.getByText(DEFAULT_COMPOSER_LABELS.shortcut)).toHaveClass("kapi-sr-only");
  });

  it("el textarea vive dentro de la superficie __field, con las acciones, y el envío queda afuera", async () => {
    const { container, user } = renderKapi(
      <KapiComposer
        onSubmit={() => {}}
        leading={<button type="button">Adjuntar</button>}
        trailing={<button type="button">Emoji</button>}
      />
    );
    const field = container.querySelector(".kapi-chatcomposer__field");
    expect(field).not.toBeNull();
    expect(field).toContainElement(box());
    expect(field).toContainElement(screen.getByRole("button", { name: "Adjuntar" }));
    expect(field).toContainElement(screen.getByRole("button", { name: "Emoji" }));
    expect(field).not.toContainElement(send());
    expect(box()).toHaveAccessibleName("Mensaje");
    await user.click(box());
    expect(box()).toHaveFocus();
    expect(field).toContainElement(document.activeElement as HTMLElement);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("Enter envía y Shift+Enter hace salto de línea sin enviar", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapi(<KapiComposer onSubmit={onSubmit} />);
    await user.click(box());
    await user.keyboard("uno{Shift>}{Enter}{/Shift}dos");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box()).toHaveValue("uno\ndos");
    await user.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith("uno\ndos");
    expect(box()).toHaveValue("");
    expect(box()).toHaveFocus();
  });

  it("con submitOn='modifier' Enter no envía y Ctrl+Enter sí", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapi(<KapiComposer submitOn="modifier" onSubmit={onSubmit} />);
    await user.click(box());
    await user.keyboard("a{Enter}b");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box()).toHaveValue("a\nb");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(onSubmit).toHaveBeenCalledWith("a\nb");
  });

  it("Ctrl+Enter no envía en el modo 'enter' (default)", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapi(<KapiComposer defaultValue="hola" onSubmit={onSubmit} />);
    await user.click(box());
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("no envía en medio de una composición IME", () => {
    const onSubmit = vi.fn();
    renderKapi(<KapiComposer defaultValue="こん" onSubmit={onSubmit} />);
    fireEvent.keyDown(box(), { key: "Enter", isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledWith("こん");
  });

  it("no envía con el campo vacío o sólo con espacios", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapi(<KapiComposer onSubmit={onSubmit} />);
    await user.click(box());
    await user.keyboard("{Enter}");
    await user.keyboard("   {Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(send()).toBeDisabled();
  });

  it("onSubmit recibe el texto recortado, también por el botón", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapi(<KapiComposer onSubmit={onSubmit} />);
    await user.type(box(), "  Hola  ");
    expect(send()).toBeEnabled();
    await user.click(send());
    expect(onSubmit).toHaveBeenCalledWith("Hola");
    expect(box()).toHaveValue("");
  });

  it("promesa que resuelve: ocupado mientras corre y se vacía al resolver", async () => {
    let resolve: () => void = () => {};
    const onSubmit = vi.fn(() => new Promise<void>((res) => (resolve = res)));
    const { user } = renderKapi(<KapiComposer onSubmit={onSubmit} />);
    await user.type(box(), "Primero");
    await user.click(send());
    expect(send()).toBeDisabled();
    expect(send()).toHaveAttribute("aria-busy", "true");
    expect(box()).toHaveValue("Primero");
    await act(async () => resolve());
    expect(box()).toHaveValue("");
    expect(send()).not.toHaveAttribute("aria-busy");
  });

  it("promesa que rechaza: conserva el borrador y deja reintentar", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      let reject: (e: unknown) => void = () => {};
      const onSubmit = vi.fn(() => new Promise<void>((_, rej) => (reject = rej)));
      const { user } = renderKapi(<KapiComposer onSubmit={onSubmit} />);
      await user.type(box(), "Reintento");
      await user.click(send());
      await act(async () => reject(new Error("Sin conexión")));
      expect(box()).toHaveValue("Reintento");
      expect(send()).toBeEnabled();
      expect(error).toHaveBeenCalled();
      await user.click(send());
      expect(onSubmit).toHaveBeenCalledTimes(2);
    } finally {
      error.mockRestore();
    }
  });

  it("lo que se escribe mientras el envío corre no se pierde al resolver", async () => {
    let resolve: () => void = () => {};
    const onSubmit = vi.fn(() => new Promise<void>((res) => (resolve = res)));
    const { user } = renderKapi(<KapiComposer onSubmit={onSubmit} />);
    await user.type(box(), "Primero");
    await user.click(send());
    await user.type(box(), " y más");
    await act(async () => resolve());
    expect(box()).toHaveValue("y más");
  });

  it("leading y trailing se dibujan, antes y después del campo", () => {
    renderKapi(
      <KapiComposer
        onSubmit={() => {}}
        leading={<button type="button">Adjuntar</button>}
        trailing={<button type="button">Emoji</button>}
      />
    );
    const attach = screen.getByRole("button", { name: "Adjuntar" });
    const emoji = screen.getByRole("button", { name: "Emoji" });
    expect(attach.compareDocumentPosition(box()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(box().compareDocumentPosition(emoji) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(emoji.compareDocumentPosition(send()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("controlado: `value` manda, `onChange` recibe el string y no se vacía solo", async () => {
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    const Host = () => {
      const [text, setText] = useState("Borrador");
      return (
        <KapiComposer
          value={text}
          onChange={(next) => {
            onChange(next);
            setText(next);
          }}
          onSubmit={onSubmit}
        />
      );
    };
    const { user } = renderKapi(<Host />);
    await user.type(box(), "!");
    expect(onChange).toHaveBeenLastCalledWith("Borrador!");
    expect(typeof onChange.mock.lastCall?.[0]).toBe("string");
    await user.click(send());
    expect(onSubmit).toHaveBeenCalledWith("Borrador!");
    expect(box()).toHaveValue("Borrador!");
  });

  it("`loading` y `disabled` bloquean el envío", () => {
    const onSubmit = vi.fn();
    const { rerender } = renderKapi(<KapiComposer defaultValue="x" loading onSubmit={onSubmit} />);
    expect(send()).toBeDisabled();
    expect(send()).toHaveAttribute("aria-busy", "true");
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    rerender(<KapiComposer defaultValue="x" disabled onSubmit={onSubmit} />);
    expect(send()).toBeDisabled();
    expect(box()).toBeDisabled();
  });

  it("contrato de campo: name, onBlur, ref, invalid/required y etiqueta del KapiField", async () => {
    const ref = createRef<HTMLTextAreaElement>();
    const onBlur = vi.fn();
    const { user } = renderKapi(
      <KapiField label="Mensaje al grupo" required>
        <KapiComposer ref={ref} name="msg" invalid onBlur={onBlur} onSubmit={() => {}} />
      </KapiField>
    );
    expect(box()).toHaveAccessibleName(/Mensaje al grupo/);
    expect(ref.current).toBe(box());
    expect(box()).toHaveAttribute("name", "msg");
    expect(box()).toHaveAttribute("aria-invalid", "true");
    expect(box()).toHaveAttribute("aria-required", "true");
    await user.click(box());
    await user.tab();
    expect(onBlur).toHaveBeenCalled();
  });

  it("className y style a la barra; ref y nativos al textarea", () => {
    const ref = createRef<HTMLTextAreaElement>();
    renderKapi(
      <KapiComposer
        ref={ref}
        onSubmit={() => {}}
        className="extra"
        style={{ marginTop: 3 }}
        maxLength={40}
        aria-describedby="ayuda"
      />
    );
    const root = box().closest(".kapi-chatcomposer");
    expect(root).toHaveClass("extra");
    expect(root).toHaveStyle({ marginTop: "3px" });
    expect(ref.current).toBe(box());
    expect(box().tagName).toBe("TEXTAREA");
    expect(box()).toHaveAttribute("maxlength", "40");
    expect(box().getAttribute("aria-describedby")).toContain("ayuda");
  });

  it("labels por prop y por KapiLocaleProvider (la prop gana)", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ composer: { send: "Send", label: "Message" } }}>
        <KapiComposer onSubmit={() => {}} labels={{ send: "Go" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Go" })).toBeInTheDocument();
    expect(box()).toHaveAccessibleName("Message");
  });

  it("axe: sin violaciones", async () => {
    const { container } = renderKapi(
      <KapiComposer
        onSubmit={() => {}}
        defaultValue="Hola"
        leading={<button type="button" aria-label="Adjuntar" />}
        trailing={<button type="button" aria-label="Emoji" />}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
