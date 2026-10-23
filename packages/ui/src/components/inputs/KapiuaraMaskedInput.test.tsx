import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraCuitInput, KapiuaraCurrencyInput, KapiuaraDniInput } from "./KapiuaraMaskedInput";

describe("KapiuaraDniInput (DOM)", () => {
  it("formatea con puntos mientras se tipea y emite sólo dígitos", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapiuara(<KapiuaraDniInput label="DNI" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "DNI" });
    await user.type(input, "12345678");
    expect(input).toHaveValue("12.345.678");
    expect(onValueChange).toHaveBeenLastCalledWith("12345678");
    expect(input).toHaveAttribute("inputmode", "numeric");
  });

  it("descarta los dígitos de más y las letras", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraDniInput label="DNI" defaultValue="12345678" onValueChange={onValueChange} />
    );
    const input = screen.getByRole("textbox", { name: "DNI" });
    await user.type(input, "9a");
    expect(input).toHaveValue("12.345.678");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("KapiuaraCuitInput (DOM)", () => {
  it("con dígito verificador correcto no marca error", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapiuara(<KapiuaraCuitInput label="CUIT" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "CUIT" });
    await user.type(input, "20123456786");
    expect(input).toHaveValue("20-12345678-6");
    expect(onValueChange).toHaveBeenLastCalledWith("20123456786", true);
    expect(input).not.toHaveAttribute("aria-invalid", "true");
  });

  it("completo e inválido: aria-invalid y el mensaje lo describe", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapiuara(<KapiuaraCuitInput label="CUIT" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "CUIT" });
    await user.type(input, "20123456780");
    expect(onValueChange).toHaveBeenLastCalledWith("20123456780", false);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/CUIT inválido/);
    expect(input).toHaveFocus();
  });
});

describe("KapiuaraCurrencyInput (DOM)", () => {
  it("agrupa miles al tipear, emite el número y completa decimales al salir", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapiuara(<KapiuaraCurrencyInput label="Importe" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Importe" });
    await user.type(input, "1234,5");
    expect(onValueChange).toHaveBeenLastCalledWith(1234.5);
    expect((input as HTMLInputElement).value).toMatch(/1\.234,5$/);
    await user.tab();
    expect((input as HTMLInputElement).value).toMatch(/1\.234,50$/);
  });

  it("vaciar emite null", async () => {
    const onValueChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraCurrencyInput label="Importe" defaultValue={10} onValueChange={onValueChange} />
    );
    await user.clear(screen.getByRole("textbox", { name: "Importe" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });
});

describe("máscaras: axe", () => {
  it("no tienen violaciones (incluido el CUIT inválido)", async () => {
    const { container } = renderKapiuara(
      <>
        <KapiuaraDniInput label="DNI" defaultValue="12345678" />
        <KapiuaraCuitInput label="CUIT" defaultValue="20123456780" />
        <KapiuaraCurrencyInput label="Importe" defaultValue={1500} />
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
