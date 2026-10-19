import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyInput } from "./CapyInput";

/** Input controlado que reporta cada valor recibido en onChange. */
const Controlled = ({ onValue, onClear }: { onValue: (v: string) => void; onClear?: () => void }) => {
  const [value, setValue] = useState("");
  return (
    <CapyInput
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

describe("CapyInput clearable (DOM)", () => {
  it("sin valor no muestra el botón de limpiar", () => {
    renderSuave(<Controlled onValue={() => {}} />);
    expect(screen.queryByRole("button", { name: "Limpiar" })).not.toBeInTheDocument();
  });

  it("tipear y limpiar llama onChange con '' y deja el foco en el input", async () => {
    const onValue = vi.fn();
    const onClear = vi.fn();
    const { user } = renderSuave(<Controlled onValue={onValue} onClear={onClear} />);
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
    const { user } = renderSuave(<CapyInput aria-label="Buscar" clearable />);
    const input = screen.getByRole("textbox", { name: "Buscar" });
    await user.type(input, "x");
    await user.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
  });

  it("no ofrece limpiar si está deshabilitado o es de sólo lectura", () => {
    renderSuave(
      <>
        <CapyInput aria-label="A" clearable disabled value="x" onChange={() => {}} />
        <CapyInput aria-label="B" clearable readOnly value="x" />
      </>
    );
    expect(screen.queryByRole("button", { name: "Limpiar" })).not.toBeInTheDocument();
  });

  it("con valor y botón de limpiar no tiene violaciones de axe", async () => {
    const { container } = renderSuave(
      <CapyInput aria-label="Nombre" clearable value="ana" onChange={() => {}} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
