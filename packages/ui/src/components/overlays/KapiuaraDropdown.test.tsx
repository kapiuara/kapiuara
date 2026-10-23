import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraDropdown } from "./KapiuaraDropdown";

const OPTIONS = ["Activo", "Inactivo", "Baja"];

const Harness = ({ onChange }: { onChange?: (v: string) => void }) => {
  const [value, setValue] = useState("Inactivo");
  return (
    <KapiuaraDropdown
      label="Estado"
      value={value}
      options={OPTIONS}
      onChange={(v) => {
        onChange?.(v);
        setValue(v);
      }}
    />
  );
};

const trigger = () => screen.getByRole("button", { name: /Estado/ });

describe("KapiuaraDropdown (DOM)", () => {
  it("click abre el listbox con el foco en la opción elegida", async () => {
    const { user } = renderKapiuara(<Harness />);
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
    const { user } = renderKapiuara(<Harness />);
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
    const { user } = renderKapiuara(<Harness onChange={onChange} />);
    await user.click(trigger());
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("Baja");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveTextContent("Baja");
  });

  it("Escape cierra sin cambiar y devuelve el foco", async () => {
    const onChange = vi.fn();
    const { user } = renderKapiuara(<Harness onChange={onChange} />);
    await user.click(trigger());
    await user.keyboard("{Escape}");
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("ArrowDown en el chip cerrado abre el menú", async () => {
    const { user } = renderKapiuara(<Harness />);
    trigger().focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Inactivo" })).toHaveFocus();
  });

  it("click en el fondo cierra sin elegir", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapiuara(<Harness onChange={onChange} />);
    await user.click(trigger());
    await user.click(container.querySelector(".kapiuara-dropdown__backdrop")!);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("no tiene violaciones de axe (cerrado y abierto)", async () => {
    const { user, container } = renderKapiuara(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(trigger());
    expect(await axe(container)).toHaveNoViolations();
  });
});
