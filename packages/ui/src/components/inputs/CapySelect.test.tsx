import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderSuave } from "../../test/renderSuave";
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
