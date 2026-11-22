import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPinInput } from "./KapiPinInput";

/*
 * Lo que justifica que esto sea un componente y no seis inputs compuestos a mano.
 *
 * Un front del ecosistema escribió 48 líneas de envoltorio para que seis cajas no se anunciaran
 * como seis campos idénticos. Eso tiene que salir por defecto, y por eso se prueba acá y no en la
 * lógica pura: el nombre de cada caja, la etiqueta del grupo y el pegado son del DOM.
 */
const cajas = () => screen.getAllByRole("textbox") as HTMLInputElement[];
const caja = (i: number) => cajas()[i]!;

describe("KapiPinInput", () => {
  it("nombra cada caja y el grupo: no son seis campos idénticos", async () => {
    const { container } = renderKapi(<KapiPinInput label="Código de verificación" />);
    expect(screen.getByRole("group", { name: /Código de verificación/ })).toBeInTheDocument();
    expect(cajas()).toHaveLength(6);
    expect(caja(0)).toHaveAccessibleName("Dígito 1 de 6");
    expect(caja(5)).toHaveAccessibleName("Dígito 6 de 6");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("escribir avanza de caja sola y avisa el código", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiPinInput label="Código" onChange={onChange} />);
    await user.click(caja(0));
    await user.keyboard("123");
    expect(onChange).toHaveBeenLastCalledWith("123");
    expect(caja(3)).toHaveFocus();
  });

  it("avisa `onComplete` al llenar la última, sin apretar nada", async () => {
    const onComplete = vi.fn();
    const { user } = renderKapi(<KapiPinInput label="Código" length={4} onComplete={onComplete} />);
    await user.click(caja(0));
    await user.keyboard("1234");
    expect(onComplete).toHaveBeenCalledWith("1234");
  });

  it("Backspace sobre una caja vacía borra la anterior y se mueve ahí", async () => {
    const { user } = renderKapi(<KapiPinInput label="Código" defaultValue="12" />);
    await user.click(caja(2));
    await user.keyboard("{Backspace}");
    expect(caja(1)).toHaveFocus();
    expect(caja(1)).toHaveValue("");
    expect(caja(0)).toHaveValue("1");
  });

  it("sólo la PRIMERA caja ofrece el código del SMS", () => {
    renderKapi(<KapiPinInput label="Código" />);
    expect(caja(0)).toHaveAttribute("autocomplete", "one-time-code");
    expect(caja(1)).toHaveAttribute("autocomplete", "off");
  });

  it("numérico saca el teclado numérico en el teléfono", () => {
    renderKapi(<KapiPinInput label="Código" />);
    expect(caja(0)).toHaveAttribute("inputmode", "numeric");
  });

  it("`name` manda el código entero al envío nativo", () => {
    const { container } = renderKapi(
      <form>
        <KapiPinInput label="Código" name="otp" defaultValue="123456" />
      </form>
    );
    expect(new FormData(container.querySelector("form")!).get("otp")).toBe("123456");
  });

  it("deshabilitado no manda valor, como un campo nativo deshabilitado", () => {
    const { container } = renderKapi(
      <form>
        <KapiPinInput label="Código" name="otp" defaultValue="123456" disabled />
      </form>
    );
    expect(new FormData(container.querySelector("form")!).get("otp")).toBe("");
  });

  it("con `error` lo muestra, marca el grupo e interrumpe", async () => {
    const { container } = renderKapi(<KapiPinInput label="Código" error="El código no es válido" />);
    expect(screen.getByText("El código no es válido")).toHaveAttribute("role", "alert");
    expect(screen.getByRole("group", { name: /Código/ })).toHaveAttribute("aria-invalid", "true");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `mask` las cajas no muestran el carácter", () => {
    const { container } = renderKapi(<KapiPinInput label="PIN" mask defaultValue="12" />);
    expect(container.querySelectorAll("input[type='password']")).toHaveLength(6);
  });
});
