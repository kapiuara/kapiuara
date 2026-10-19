import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyField } from "./CapyField";
import { CapyInput } from "./CapyInput";
import { CapyInputGroup } from "./CapyInputGroup";
import { CapySelect } from "./CapySelect";

const currencies = [
  { value: "ars", label: "ARS" },
  { value: "usd", label: "USD" }
];

const Grouped = () => (
  <CapyField label="Monto" help="Sin centavos">
    <CapyInputGroup>
      <CapySelect aria-label="Moneda" isSearchable={false} options={currencies} defaultValue="ars" />
      <CapyInput />
    </CapyInputGroup>
  </CapyField>
);

describe("CapyInputGroup dentro de CapyField (DOM)", () => {
  it("no repite ids entre el select y el input", () => {
    const { container } = renderSuave(<Grouped />);
    const ids = Array.from(container.querySelectorAll("[id]"), (el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("la etiqueta del campo apunta al input de texto, no al select", () => {
    renderSuave(<Grouped />);
    const input = screen.getByLabelText("Monto");
    expect(input.tagName).toBe("INPUT");
    expect(input).toHaveAttribute("aria-describedby", expect.stringContaining("help"));
    const select = screen.getByRole("combobox", { name: "Moneda" });
    expect(select.id).not.toBe(input.id);
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderSuave(<Grouped />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
