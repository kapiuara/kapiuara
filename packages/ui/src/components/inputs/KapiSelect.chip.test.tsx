import { screen } from "@testing-library/react";
import { Filter } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiField } from "./KapiField";
import { KapiSelect, selectClasses } from "./KapiSelect";

const options = [
  { value: "activo", label: "Activo" },
  { value: "baja", label: "Baja" }
];

describe("selectClasses con chip", () => {
  it("el chip usa la caja del chip de filtro del sistema y no la del campo", () => {
    const cls = selectClasses({ chip: true, open: true, disabled: true, className: "extra" }).split(" ");
    expect(cls).toEqual(
      expect.arrayContaining([
        "kapi-filterchip",
        "kapisel--chip",
        "kapisel--open",
        "kapisel--disabled",
        "extra"
      ])
    );
    expect(cls).not.toContain("kapisel");
    expect(cls).not.toContain("kapisel--md");
  });

  it("sin chip no cambia", () => {
    expect(selectClasses({})).toBe("kapisel kapisel--md");
  });
});

describe('KapiSelect variant="chip"', () => {
  it("dibuja ícono y rótulo dentro del chip, sin búsqueda, y el rótulo nombra al control", () => {
    const { container } = renderKapi(
      <KapiSelect
        variant="chip"
        label="Estado"
        icon={<Filter size={14} data-testid="ico" />}
        options={options}
        defaultValue="activo"
      />
    );
    const combo = screen.getByRole("combobox", { name: "Estado" });
    expect(combo.tagName).toBe("DIV");
    expect(container.querySelector("input[type=text]")).toBeNull();
    const root = container.querySelector(".kapisel--chip")!;
    expect(root).toHaveClass("kapi-filterchip");
    expect(root).toContainElement(screen.getByTestId("ico"));
    expect(root.querySelector(".kapisel__chiplabel")).toHaveTextContent("Estado:");
    expect(combo).toHaveTextContent("Activo");
  });

  it("elige con el teclado y avisa con el valor", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect variant="chip" label="Estado" options={options} defaultValue="activo" onChange={onChange} />
    );
    screen.getByRole("combobox", { name: "Estado" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("baja");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("searchable explícito sigue mandando", () => {
    const { container } = renderKapi(
      <KapiSelect variant="chip" label="Estado" searchable options={options} />
    );
    expect(container.querySelector("input[type=text]")).not.toBeNull();
  });

  it("dentro de un KapiField, el rótulo del campo gana", () => {
    renderKapi(
      <KapiField label="Situación">
        <KapiSelect variant="chip" label="Estado" options={options} />
      </KapiField>
    );
    expect(screen.getByRole("combobox", { name: "Situación" })).toBeInTheDocument();
  });

  it("el ícono y el rótulo sólo se dibujan en el chip", () => {
    const { container } = renderKapi(
      <KapiSelect label="Estado" aria-label="Estado" icon={<span data-testid="ico" />} options={options} />
    );
    expect(container.querySelector(".kapisel__chiplabel")).toBeNull();
    expect(screen.queryByTestId("ico")).toBeNull();
  });

  it("no tiene violaciones de axe (cerrado y abierto)", async () => {
    const { user, container } = renderKapi(
      <KapiSelect variant="chip" label="Estado" options={options} defaultValue="activo" />
    );
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("combobox", { name: "Estado" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
