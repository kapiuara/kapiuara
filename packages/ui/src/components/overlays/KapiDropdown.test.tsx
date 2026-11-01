import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiDropdown } from "./KapiDropdown";

const OPTIONS = ["Activo", "Inactivo", "Baja"];

const Harness = ({ onChange, disabled = false }: { onChange?: (v: string) => void; disabled?: boolean }) => {
  const [value, setValue] = useState("Inactivo");
  return (
    <KapiDropdown
      label="Estado"
      value={value}
      options={OPTIONS}
      disabled={disabled}
      onChange={(v) => {
        onChange?.(v);
        setValue(v);
      }}
    />
  );
};

const trigger = () => screen.getByRole("button", { name: /Estado/ });

describe("KapiDropdown (DOM)", () => {
  it("click abre el listbox con el foco en la opción elegida", async () => {
    const { user } = renderKapi(<Harness />);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveAttribute("aria-haspopup", "listbox");
    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox", { name: /Estado/ });
    expect(trigger()).toHaveAttribute("aria-controls", listbox.id);
    const selected = screen.getByRole("option", { name: "Inactivo" });
    expect(selected).toHaveAttribute("aria-selected", "true");
    expect(selected).toHaveFocus();
  });

  it("flechas recorren las opciones (con vuelta) y Home/End van a los extremos", async () => {
    const { user } = renderKapi(<Harness />);
    await user.click(trigger());
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: "Baja" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: "Activo" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("option", { name: "Baja" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("option", { name: "Activo" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("option", { name: "Baja" })).toHaveFocus();
  });

  it("Enter elige la opción, cierra y devuelve el foco al chip", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness onChange={onChange} />);
    await user.click(trigger());
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("Baja");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveTextContent("Baja");
  });

  it("Escape cierra sin cambiar y devuelve el foco", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness onChange={onChange} />);
    await user.click(trigger());
    await user.keyboard("{Escape}");
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("ArrowDown en el chip cerrado abre el menú", async () => {
    const { user } = renderKapi(<Harness />);
    trigger().focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Inactivo" })).toHaveFocus();
  });

  it("click en el fondo cierra sin elegir", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(<Harness onChange={onChange} />);
    await user.click(trigger());
    await user.click(container.querySelector(".kapi-dropdown__backdrop")!);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("no tiene violaciones de axe (cerrado y abierto)", async () => {
    const { user, container } = renderKapi(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(trigger());
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiDropdown deshabilitado", () => {
  it("el disparador lleva `disabled` nativo y sale del orden de tabulación", async () => {
    const { user } = renderKapi(<Harness disabled />);
    expect(trigger()).toBeDisabled();
    await user.tab();
    expect(trigger()).not.toHaveFocus();
  });

  it("no abre el menú por ningún camino: click, Enter, Espacio ni flechas", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(<Harness disabled onChange={onChange} />);
    await user.click(trigger());
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    // Las teclas sólo llegan al elemento enfocado: se verifica que el chip NO pueda tomar el foco,
    // que es lo que cierra de una vez Enter, Espacio y las flechas.
    trigger().focus();
    expect(trigger()).not.toHaveFocus();
    await user.keyboard("{Enter}{ }{ArrowDown}{ArrowUp}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(container.querySelector(".kapi-dropdown__backdrop")).toBeNull();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).not.toHaveAttribute("aria-controls");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("si se deshabilita con el menú abierto, lo cierra", async () => {
    const Switcher = () => {
      const [off, setOff] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOff(true)}>
            Apagar
          </button>
          <Harness disabled={off} />
        </>
      );
    };
    const { user } = renderKapi(<Switcher />);
    await user.click(trigger());
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apagar" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("sigue siendo el chip de filtro del sistema y no tiene violaciones de axe", async () => {
    const { container } = renderKapi(<Harness disabled />);
    expect(trigger()).toHaveClass("kapi-filterchip");
    expect(await axe(container)).toHaveNoViolations();
  });
});
