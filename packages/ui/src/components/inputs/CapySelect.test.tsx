import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderSuave } from "../../test/renderSuave";
import { axe } from "../../test/axe";
import { CapyField } from "./CapyField";
import { CapySelect } from "./CapySelect";

const options = [
  { value: "a", label: "Alfa" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma" }
];

describe("CapySelect mouse (DOM)", () => {
  it("click en una opción del menú portaleado la elige (el mousedown no cierra el menú antes)", async () => {
    const onChange = vi.fn();
    const { user } = renderSuave(
      <CapySelect aria-label="Letra" isSearchable={false} options={options} onChange={onChange} />
    );
    await user.click(screen.getByRole("combobox", { name: "Letra" }));
    await user.click(screen.getByRole("option", { name: "Beta" }));
    expect(onChange).toHaveBeenCalledWith("b");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("con búsqueda, click en una opción también la elige", async () => {
    const onChange = vi.fn();
    const { user } = renderSuave(<CapySelect aria-label="Letra" options={options} onChange={onChange} />);
    await user.click(screen.getByRole("combobox", { name: "Letra" }));
    await user.click(screen.getByRole("option", { name: "Gamma" }));
    expect(onChange).toHaveBeenCalledWith("c");
  });
});

describe("CapySelect teclado y ARIA (DOM)", () => {
  const setup = (onChange = vi.fn()) => {
    const utils = renderSuave(
      <CapySelect aria-label="Letra" isSearchable={false} options={options} onChange={onChange} />
    );
    return { ...utils, onChange, combo: screen.getByRole("combobox", { name: "Letra" }) };
  };

  it("cerrado: aria-expanded=false y sin activedescendant", () => {
    const { combo } = setup();
    expect(combo).toHaveAttribute("aria-expanded", "false");
    expect(combo).not.toHaveAttribute("aria-activedescendant");
    expect(combo).toHaveAttribute("aria-haspopup", "listbox");
  });

  it("ArrowDown abre, las flechas mueven la opción activa y Enter elige", async () => {
    const { user, combo, onChange } = setup();
    await user.tab();
    expect(combo).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(combo).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox");
    expect(combo).toHaveAttribute("aria-controls", listbox.id);
    const first = screen.getByRole("option", { name: "Alfa" });
    expect(combo).toHaveAttribute("aria-activedescendant", first.id);

    await user.keyboard("{ArrowDown}");
    expect(combo).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Beta" }).id);
    await user.keyboard("{End}");
    expect(combo).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Gamma" }).id);

    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledWith("c");
    expect(combo).toHaveAttribute("aria-expanded", "false");
    expect(combo).toHaveFocus();
  });

  it("Escape cierra sin elegir y el foco queda en el combobox", async () => {
    const { user, combo, onChange } = setup();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(combo).toHaveAttribute("aria-expanded", "false");
    expect(combo).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("la opción elegida queda aria-selected al reabrir", async () => {
    const { user } = renderSuave(
      <CapySelect aria-label="Letra" isSearchable={false} options={options} defaultValue="b" />
    );
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: "Beta" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("option", { name: "Alfa" })).toHaveAttribute("aria-selected", "false");
  });

  it("dentro de un CapyField el label nombra al combobox (con y sin búsqueda)", () => {
    renderSuave(
      <>
        <CapyField label="Carrera">
          <CapySelect isSearchable={false} options={options} />
        </CapyField>
        <CapyField label="Sede">
          <CapySelect options={options} />
        </CapyField>
      </>
    );
    expect(screen.getByRole("combobox", { name: "Carrera" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Sede" })).toBeInTheDocument();
  });

  it("cerrado y abierto no tiene violaciones de axe", async () => {
    const { user, container } = setup();
    expect(await axe(container)).toHaveNoViolations();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(await axe(container)).toHaveNoViolations();
  });
});
