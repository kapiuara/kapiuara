import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraInput } from "./KapiuaraInput";

/** Input controlado que reporta cada valor recibido en onChange. */
const Controlled = ({ onValue, onClear }: { onValue: (v: string) => void; onClear?: () => void }) => {
  const [value, setValue] = useState("");
  return (
    <KapiuaraInput
      aria-label="Nombre"
      clearable
      onClear={onClear}
      value={value}
      onChange={(e) => {
        onValue(e.target.value);
        setValue(e.target.value);
      }}
    />
  );
};

describe("KapiuaraInput clearable (DOM)", () => {
  it("sin valor no muestra el botón de limpiar", () => {
    renderKapiuara(<Controlled onValue={() => {}} />);
    expect(screen.queryByRole("button", { name: "Limpiar" })).not.toBeInTheDocument();
  });

  it("tipear y limpiar llama onChange con '' y deja el foco en el input", async () => {
    const onValue = vi.fn();
    const onClear = vi.fn();
    const { user } = renderKapiuara(<Controlled onValue={onValue} onClear={onClear} />);
    const input = screen.getByRole("textbox", { name: "Nombre" });

    await user.type(input, "ana");
    expect(onValue).toHaveBeenLastCalledWith("ana");

    await user.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(onValue).toHaveBeenLastCalledWith("");
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Limpiar" })).not.toBeInTheDocument();
  });

  it("no controlado: el botón aparece al tipear y vacía el campo", async () => {
    const { user } = renderKapiuara(<KapiuaraInput aria-label="Buscar" clearable />);
    const input = screen.getByRole("textbox", { name: "Buscar" });
    await user.type(input, "x");
    await user.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
  });

  it("no ofrece limpiar si está deshabilitado o es de sólo lectura", () => {
    renderKapiuara(
      <>
        <KapiuaraInput aria-label="A" clearable disabled value="x" onChange={() => {}} />
        <KapiuaraInput aria-label="B" clearable readOnly value="x" />
      </>
    );
    expect(screen.queryByRole("button", { name: "Limpiar" })).not.toBeInTheDocument();
  });

  it("con valor y botón de limpiar no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(
      <KapiuaraInput aria-label="Nombre" clearable value="ana" onChange={() => {}} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiuaraInput shortcut (DOM)", () => {
  it("muestra el atajo como <kbd> decorativo y lo anuncia con aria-keyshortcuts", () => {
    const { container } = renderKapiuara(<KapiuaraInput aria-label="Buscar" shortcut="/" />);
    const input = screen.getByRole("textbox", { name: "Buscar" });
    expect(input).toHaveAttribute("aria-keyshortcuts", "/");
    const kbd = container.querySelector("kbd.kapiuara-inputbox__kbd");
    expect(kbd).toHaveTextContent("/");
    expect(kbd).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".kapiuara-inputbox")).toContainElement(input);
  });

  it("se oculta mientras hay texto (deja lugar al valor y al botón de limpiar)", async () => {
    const { user, container } = renderKapiuara(<KapiuaraInput aria-label="Buscar" shortcut="/" clearable />);
    await user.type(screen.getByRole("textbox"), "ana");
    expect(container.querySelector("kbd")).toBeNull();
    expect(screen.getByRole("button", { name: "Limpiar" })).toBeInTheDocument();
  });

  it("un aria-keyshortcuts propio gana; sin shortcut no hay kbd ni caja (markup de siempre)", () => {
    const { container, rerender } = renderKapiuara(
      <KapiuaraInput aria-label="Buscar" shortcut="/" aria-keyshortcuts="Control+K /" />
    );
    expect(screen.getByRole("textbox")).toHaveAttribute("aria-keyshortcuts", "Control+K /");
    rerender(<KapiuaraInput aria-label="Buscar" />);
    expect(container.querySelector("kbd")).toBeNull();
    expect(container.querySelector(".kapiuara-inputbox")).toBeNull();
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-keyshortcuts");
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<KapiuaraInput aria-label="Buscar" shortcut="/" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiuaraInput con label/help/status (DOM)", () => {
  it("el label nombra al input y la ayuda lo describe", () => {
    renderKapiuara(<KapiuaraInput label="Email" help="Usá tu correo institucional" required />);
    const input = screen.getByRole("textbox", { name: /Email/ });
    const help = screen.getByText("Usá tu correo institucional");
    expect(input).toHaveAttribute("aria-describedby", expect.stringContaining(help.id));
    expect(input).toHaveAccessibleDescription("Usá tu correo institucional");
    expect(input).toBeRequired();
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("status err marca aria-invalid; ok no", () => {
    renderKapiuara(
      <>
        <KapiuaraInput label="Mal" status="err" help="Formato inválido" />
        <KapiuaraInput label="Bien" status="ok" />
      </>
    );
    expect(screen.getByRole("textbox", { name: "Mal" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("textbox", { name: "Mal" })).toHaveAccessibleDescription("Formato inválido");
    expect(screen.getByRole("textbox", { name: "Bien" })).not.toHaveAttribute("aria-invalid");
  });

  it("los adornos prefijo/sufijo se suman a la descripción", () => {
    renderKapiuara(<KapiuaraInput label="Precio" prefix="$" suffix="ARS" help="Final" />);
    expect(screen.getByRole("textbox", { name: "Precio" })).toHaveAccessibleDescription("Final $ ARS");
  });

  it("multiline renderiza un textarea etiquetado", () => {
    renderKapiuara(<KapiuaraInput multiline label="Notas" />);
    expect(screen.getByRole("textbox", { name: "Notas" }).tagName).toBe("TEXTAREA");
  });

  it("label + help + error no tienen violaciones de axe", async () => {
    const { container } = renderKapiuara(
      <>
        <KapiuaraInput label="Email" help="Ayuda" required />
        <KapiuaraInput label="Mal" status="err" help="Formato inválido" />
        <KapiuaraInput label="Precio" prefix="$" startIcon={<svg />} />
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
