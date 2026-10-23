import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraField } from "./KapiuaraField";
import { KapiuaraInput } from "./KapiuaraInput";
import { KapiuaraInputGroup } from "./KapiuaraInputGroup";
import { KapiuaraSelect } from "./KapiuaraSelect";

const currencies = [
  { value: "ars", label: "ARS" },
  { value: "usd", label: "USD" }
];

const Grouped = () => (
  <KapiuaraField label="Monto" help="Sin centavos">
    <KapiuaraInputGroup>
      <KapiuaraSelect aria-label="Moneda" searchable={false} options={currencies} defaultValue="ars" />
      <KapiuaraInput />
    </KapiuaraInputGroup>
  </KapiuaraField>
);

describe("KapiuaraInputGroup dentro de KapiuaraField (DOM)", () => {
  it("no repite ids entre el select y el input", () => {
    const { container } = renderKapiuara(<Grouped />);
    const ids = Array.from(container.querySelectorAll("[id]"), (el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("la etiqueta del campo apunta al input de texto, no al select", () => {
    renderKapiuara(<Grouped />);
    const input = screen.getByLabelText("Monto");
    expect(input.tagName).toBe("INPUT");
    expect(input).toHaveAttribute("aria-describedby", expect.stringContaining("help"));
    const select = screen.getByRole("combobox", { name: "Moneda" });
    expect(select.id).not.toBe(input.id);
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<Grouped />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
