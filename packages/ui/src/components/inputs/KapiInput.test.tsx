import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiInput } from "./KapiInput";
import { KapiTextarea } from "./KapiTextarea";

/** Input controlado que reporta cada valor recibido en onChange. */
const Controlled = ({ onValue, onClear }: { onValue: (v: string) => void; onClear?: () => void }) => {
  const [value, setValue] = useState("");
  return (
    <KapiInput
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

describe("KapiInput clearable (DOM)", () => {
  it("sin valor no muestra el botón de limpiar", () => {
    renderKapi(<Controlled onValue={() => {}} />);
    expect(screen.queryByRole("button", { name: "Limpiar" })).not.toBeInTheDocument();
  });

  it("tipear y limpiar llama onChange con '' y deja el foco en el input", async () => {
    const onValue = vi.fn();
    const onClear = vi.fn();
    const { user } = renderKapi(<Controlled onValue={onValue} onClear={onClear} />);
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
    const { user } = renderKapi(<KapiInput aria-label="Buscar" clearable />);
    const input = screen.getByRole("textbox", { name: "Buscar" });
    await user.type(input, "x");
    await user.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
  });

  it("no ofrece limpiar si está deshabilitado o es de sólo lectura", () => {
    renderKapi(
      <>
        <KapiInput aria-label="A" clearable disabled value="x" onChange={() => {}} />
        <KapiInput aria-label="B" clearable readOnly value="x" />
      </>
    );
    expect(screen.queryByRole("button", { name: "Limpiar" })).not.toBeInTheDocument();
  });

  it("con valor y botón de limpiar no tiene violaciones de axe", async () => {
    const { container } = renderKapi(
      <KapiInput aria-label="Nombre" clearable value="ana" onChange={() => {}} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiInput shortcut (DOM)", () => {
  it("muestra el atajo como <kbd> decorativo y lo anuncia con aria-keyshortcuts", () => {
    const { container } = renderKapi(<KapiInput aria-label="Buscar" shortcut="/" />);
    const input = screen.getByRole("textbox", { name: "Buscar" });
    expect(input).toHaveAttribute("aria-keyshortcuts", "/");
    const kbd = container.querySelector("kbd.kapi-inputbox__kbd");
    expect(kbd).toHaveTextContent("/");
    expect(kbd).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".kapi-inputbox")).toContainElement(input);
  });

  it("se oculta mientras hay texto (deja lugar al valor y al botón de limpiar)", async () => {
    const { user, container } = renderKapi(<KapiInput aria-label="Buscar" shortcut="/" clearable />);
    await user.type(screen.getByRole("textbox"), "ana");
    expect(container.querySelector("kbd")).toBeNull();
    expect(screen.getByRole("button", { name: "Limpiar" })).toBeInTheDocument();
  });

  it("un aria-keyshortcuts propio gana; sin shortcut no hay kbd ni caja (markup de siempre)", () => {
    const { container, rerender } = renderKapi(
      <KapiInput aria-label="Buscar" shortcut="/" aria-keyshortcuts="Control+K /" />
    );
    expect(screen.getByRole("textbox")).toHaveAttribute("aria-keyshortcuts", "Control+K /");
    rerender(<KapiInput aria-label="Buscar" />);
    expect(container.querySelector("kbd")).toBeNull();
    expect(container.querySelector(".kapi-inputbox")).toBeNull();
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-keyshortcuts");
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(<KapiInput aria-label="Buscar" shortcut="/" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiInput con label/help/status (DOM)", () => {
  it("el label nombra al input y la ayuda lo describe", () => {
    renderKapi(<KapiInput label="Email" help="Usá tu correo institucional" required />);
    const input = screen.getByRole("textbox", { name: /Email/ });
    const help = screen.getByText("Usá tu correo institucional");
    expect(input).toHaveAttribute("aria-describedby", expect.stringContaining(help.id));
    expect(input).toHaveAccessibleDescription("Usá tu correo institucional");
    expect(input).toBeRequired();
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("status err marca aria-invalid; ok no", () => {
    renderKapi(
      <>
        <KapiInput label="Mal" invalid help="Formato inválido" />
        <KapiInput label="Bien" status="ok" />
      </>
    );
    expect(screen.getByRole("textbox", { name: "Mal" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("textbox", { name: "Mal" })).toHaveAccessibleDescription("Formato inválido");
    expect(screen.getByRole("textbox", { name: "Bien" })).not.toHaveAttribute("aria-invalid");
  });

  it("los adornos prefijo/sufijo se suman a la descripción", () => {
    renderKapi(<KapiInput label="Precio" prefix="$" suffix="ARS" help="Final" />);
    expect(screen.getByRole("textbox", { name: "Precio" })).toHaveAccessibleDescription("Final $ ARS");
  });

  it("multiline renderiza un textarea etiquetado", () => {
    renderKapi(<KapiInput multiline label="Notas" />);
    expect(screen.getByRole("textbox", { name: "Notas" }).tagName).toBe("TEXTAREA");
  });

  it("label + help + error no tienen violaciones de axe", async () => {
    const { container } = renderKapi(
      <>
        <KapiInput label="Email" help="Ayuda" required />
        <KapiInput label="Mal" invalid help="Formato inválido" />
        <KapiInput label="Precio" prefix="$" startIcon={<svg />} />
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("`style` acompaña a `className`", () => {
  /*
   * Con adornos, `KapiInput` se dibuja como caja y `className` va a la caja porque es la que se ve
   * y ocupa el lugar. `style` viajaba al `<input>` de adentro, así que un `marginBottom` quedaba
   * encerrado y la página no crecía: la misma intención del consumidor terminaba en dos elementos
   * distintos según la prop. Apareció migrando el portal (16px de alto perdidos en /admin/contrasenas).
   */
  it("con adornos, el estilo va a la caja, igual que la clase", () => {
    const { container } = renderKapi(
      <KapiInput reveal aria-label="Clave" style={{ marginBottom: 16 }} className="mia" />
    );
    const caja = container.querySelector(".kapi-inputbox") as HTMLElement;
    expect(caja).toHaveClass("mia");
    expect(caja.style.marginBottom).toBe("16px");
    expect((container.querySelector("input") as HTMLElement).style.marginBottom).toBe("");
  });

  it("sin adornos no hay caja: los dos van al control", () => {
    const { container } = renderKapi(
      <KapiInput aria-label="Nombre" style={{ marginBottom: 16 }} className="mia" />
    );
    const input = container.querySelector("input") as HTMLElement;
    expect(input).toHaveClass("mia");
    expect(input.style.marginBottom).toBe("16px");
  });
});

describe("mono: letra monoespaciada", () => {
  it("llega al control en input, con adornos y en textarea; por defecto no", () => {
    const { rerender } = renderKapi(<KapiInput aria-label="Clave" />);
    expect(screen.getByRole("textbox")).not.toHaveClass("kapi-input--mono");
    rerender(<KapiInput aria-label="Clave" mono />);
    expect(screen.getByRole("textbox")).toHaveClass("kapi-input--mono");
    rerender(<KapiInput aria-label="Clave" mono clearable defaultValue="x" />);
    expect(screen.getByRole("textbox")).toHaveClass("kapi-input--mono");
    rerender(<KapiInput aria-label="Clave" mono multiline />);
    expect(screen.getByRole("textbox")).toHaveClass("kapi-input--mono");
    rerender(<KapiTextarea aria-label="Clave" mono />);
    expect(screen.getByRole("textbox")).toHaveClass("kapi-input--mono", "kapi-textarea");
  });
});
