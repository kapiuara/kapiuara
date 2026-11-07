import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCuitInput, KapiCurrencyInput, KapiDniInput } from "./KapiMaskedInput";

describe("KapiDniInput (DOM)", () => {
  it("formatea con puntos mientras se tipea y emite sólo dígitos", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapi(<KapiDniInput label="DNI" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "DNI" });
    await user.type(input, "12345678");
    expect(input).toHaveValue("12.345.678");
    expect(onValueChange).toHaveBeenLastCalledWith("12345678");
    expect(input).toHaveAttribute("inputmode", "numeric");
  });

  it("descarta los dígitos de más y las letras", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapi(
      <KapiDniInput label="DNI" defaultValue="12345678" onValueChange={onValueChange} />
    );
    const input = screen.getByRole("textbox", { name: "DNI" });
    await user.type(input, "9a");
    expect(input).toHaveValue("12.345.678");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("KapiCuitInput (DOM)", () => {
  it("con dígito verificador correcto no marca error", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapi(<KapiCuitInput label="CUIT" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "CUIT" });
    await user.type(input, "20123456786");
    expect(input).toHaveValue("20-12345678-6");
    expect(onValueChange).toHaveBeenLastCalledWith("20123456786", true);
    expect(input).not.toHaveAttribute("aria-invalid", "true");
  });

  it("completo e inválido: aria-invalid y el mensaje lo describe", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapi(<KapiCuitInput label="CUIT" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "CUIT" });
    await user.type(input, "20123456780");
    expect(onValueChange).toHaveBeenLastCalledWith("20123456780", false);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/CUIT inválido/);
    expect(input).toHaveFocus();
  });
});

describe("KapiCurrencyInput (DOM)", () => {
  it("agrupa miles al tipear, emite el número y completa decimales al salir", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapi(<KapiCurrencyInput label="Importe" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Importe" });
    await user.type(input, "1234,5");
    expect(onValueChange).toHaveBeenLastCalledWith(1234.5);
    expect((input as HTMLInputElement).value).toMatch(/1\.234,5$/);
    await user.tab();
    expect((input as HTMLInputElement).value).toMatch(/1\.234,50$/);
  });

  it("vaciar emite null", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapi(
      <KapiCurrencyInput label="Importe" defaultValue={10} onValueChange={onValueChange} />
    );
    await user.clear(screen.getByRole("textbox", { name: "Importe" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });
});

describe("máscaras: axe", () => {
  it("no tienen violaciones (incluido el CUIT inválido)", async () => {
    const { container } = renderKapi(
      <>
        <KapiDniInput label="DNI" defaultValue="12345678" />
        <KapiCuitInput label="CUIT" defaultValue="20123456780" />
        <KapiCurrencyInput label="Importe" defaultValue={1500} />
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiCurrencyInput: importes negativos (DOM)", () => {
  it("un valor negativo conserva el signo al entrar y salir del campo, sin avisar un cambio", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapi(
      <>
        <KapiCurrencyInput aria-label="Saldo" defaultValue={-1500} onValueChange={onValueChange} />
        <button>Otro</button>
      </>
    );
    const input = screen.getByLabelText<HTMLInputElement>("Saldo");
    expect(input.value).toBe("-$ 1.500,00");
    await user.click(input);
    await user.click(screen.getByRole("button", { name: "Otro" }));
    expect(input.value).toBe("-$ 1.500,00");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("se puede tipear un importe negativo empezando por `-`", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapi(<KapiCurrencyInput aria-label="Ajuste" onValueChange={onValueChange} />);
    const input = screen.getByLabelText<HTMLInputElement>("Ajuste");
    await user.type(input, "-250");
    expect(input.value).toBe("-$ 250");
    expect(onValueChange).toHaveBeenLastCalledWith(-250);
    await user.tab();
    expect(input.value).toBe("-$ 250,00");
  });
});

describe("máscaras en un formulario nativo", () => {
  const enviado = (container: HTMLElement) =>
    Object.fromEntries(new FormData(container.querySelector("form")!).entries());

  it("envía el valor crudo, no el texto enmascarado", () => {
    const { container } = renderKapi(
      <form>
        <KapiDniInput name="dni" defaultValue="12345678" label="DNI" />
        <KapiCuitInput name="cuit" defaultValue="20123456789" label="CUIT" />
        <KapiCurrencyInput name="monto" defaultValue={1234.5} label="Monto" />
      </form>
    );

    // Lo que ve la persona sigue enmascarado.
    expect(screen.getByRole("textbox", { name: "DNI" })).toHaveValue("12.345.678");

    // Lo que viaja al servidor, no: un importe con `$` y puntos de miles no es un número.
    expect(enviado(container)).toEqual({
      dni: "12345678",
      cuit: "20123456789",
      monto: "1234.5"
    });
  });

  it("el campo visible no lleva `name`, así no se envía dos veces", () => {
    renderKapi(<KapiDniInput name="dni" defaultValue="12345678" label="DNI" />);
    expect(screen.getByRole("textbox", { name: "DNI" })).not.toHaveAttribute("name");
  });

  it("con `disabled` no envía nada, como un campo nativo", () => {
    const { container } = renderKapi(
      <form>
        <KapiDniInput name="dni" defaultValue="12345678" label="DNI" disabled />
      </form>
    );
    expect(enviado(container)).toEqual({});
  });

  it("vacío envía cadena vacía", () => {
    const { container } = renderKapi(
      <form>
        <KapiDniInput name="dni" label="DNI" />
        <KapiCurrencyInput name="monto" label="Monto" />
      </form>
    );
    expect(enviado(container)).toEqual({ dni: "", monto: "" });
  });
});
