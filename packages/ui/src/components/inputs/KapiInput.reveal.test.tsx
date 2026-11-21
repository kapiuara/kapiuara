import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { KapiInput } from "./KapiInput";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";

describe("KapiInput reveal", () => {
  it("arranca oculto y el botón dice qué va a hacer", () => {
    render(<KapiInput type="password" reveal aria-label="Clave" />);
    expect(screen.getByLabelText("Clave")).toHaveAttribute("type", "password");
    const ojo = screen.getByRole("button", { name: "Mostrar la contraseña" });
    expect(ojo).toHaveAttribute("aria-pressed", "false");
  });

  it("al apretarlo se ve, y el nombre y el estado cambian", async () => {
    const user = userEvent.setup();
    render(<KapiInput type="password" reveal aria-label="Clave" />);
    await user.click(screen.getByRole("button", { name: "Mostrar la contraseña" }));
    expect(screen.getByLabelText("Clave")).toHaveAttribute("type", "text");
    const ojo = screen.getByRole("button", { name: "Ocultar la contraseña" });
    expect(ojo).toHaveAttribute("aria-pressed", "true");
    await user.click(ojo);
    expect(screen.getByLabelText("Clave")).toHaveAttribute("type", "password");
  });

  /*
   * SE LLEGA CON EL TECLADO, a diferencia del botón de limpiar.
   *
   * Ese se deja fuera del tabulador porque tiene alternativa —seleccionar todo y borrar—; el ojo no
   * tiene ninguna. Quien escribe con el teclado y quiere revisar lo que tipeó se quedaría sin
   * forma de hacerlo.
   */
  it("se alcanza con Tab y se activa con Enter", async () => {
    const user = userEvent.setup();
    render(<KapiInput type="password" reveal aria-label="Clave" />);
    screen.getByLabelText("Clave").focus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Mostrar la contraseña" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByLabelText("Clave")).toHaveAttribute("type", "text");
  });

  it("no pierde lo escrito al alternar", async () => {
    const user = userEvent.setup();
    render(<KapiInput type="password" reveal aria-label="Clave" />);
    await user.type(screen.getByLabelText("Clave"), "s3creta");
    await user.click(screen.getByRole("button", { name: "Mostrar la contraseña" }));
    expect(screen.getByLabelText("Clave")).toHaveValue("s3creta");
  });

  it("convive con `clearable`: los dos botones y los dos andan", async () => {
    const user = userEvent.setup();
    render(<KapiInput type="password" reveal clearable defaultValue="abc" aria-label="Clave" />);
    expect(screen.getByRole("button", { name: "Limpiar" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mostrar la contraseña" }));
    expect(screen.getByLabelText("Clave")).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(screen.getByLabelText("Clave")).toHaveValue("");
  });

  it("el texto sale del locale, como el resto del copy", () => {
    render(
      <KapiLocaleProvider labels={{ input: { show: "Ver", hide: "Tapar" } }}>
        <KapiInput type="password" reveal aria-label="Clave" />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Ver" })).toBeInTheDocument();
  });

  it("sin `reveal` no hay botón ni cambia el tipo", () => {
    render(<KapiInput type="password" aria-label="Clave" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Clave")).toHaveAttribute("type", "password");
  });

  it("sin violaciones de accesibilidad", async () => {
    const { container } = render(<KapiInput type="password" reveal label="Contraseña" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
