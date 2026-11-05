import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSelect, type KapiSelectRenderContext } from "./KapiSelect";

const options = [
  { value: "a", label: "Alfa" },
  { value: "b", label: "Beta", disabled: true },
  { value: "c", label: "Gamma" }
];

describe("KapiSelect renderOption con contexto (DOM)", () => {
  it("recibe { selected, active, disabled, query } por opción", async () => {
    const calls = new Map<string, KapiSelectRenderContext>();
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Letra"
        options={options}
        defaultValue="c"
        renderOption={(opt, ctx) => {
          calls.set(opt.value, ctx);
          return opt.label;
        }}
      />
    );
    await user.click(screen.getByRole("combobox", { name: "Letra" }));
    expect(calls.get("c")).toEqual({ selected: true, active: true, disabled: false, query: "" });
    expect(calls.get("b")).toEqual({ selected: false, active: false, disabled: true, query: "" });
    await user.keyboard("a");
    expect(calls.get("a")).toMatchObject({ query: "a", selected: false });
  });

  it("la forma de un argumento sigue funcionando (comportamiento previo)", async () => {
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Letra"
        searchable={false}
        options={options}
        renderOption={(opt) => <strong>{opt.label.toUpperCase()}</strong>}
      />
    );
    await user.click(screen.getByRole("combobox", { name: "Letra" }));
    expect(screen.getByRole("option", { name: "ALFA" })).toBeInTheDocument();
  });
});

describe("KapiSelect renderValue (DOM)", () => {
  it("single: dibuja el contenido del disparador cerrado con la opción elegida", () => {
    const renderValue = vi.fn((selected: readonly { label: string }[]) => (
      <em data-testid="valor">{selected.map((o) => o.label).join(" + ")}</em>
    ));
    renderKapi(
      <KapiSelect
        aria-label="Letra"
        searchable={false}
        options={options}
        defaultValue="a"
        renderValue={renderValue}
      />
    );
    expect(screen.getByTestId("valor")).toHaveTextContent("Alfa");
    expect(renderValue).toHaveBeenCalledWith([expect.objectContaining({ value: "a" })]);
    // El nombre accesible del valor sigue saliendo de los labels.
    expect(screen.getByRole("combobox", { name: "Letra" })).toHaveAccessibleDescription(/Alfa/);
  });

  it("single con búsqueda: el valor propio se ve mientras no se tipea", async () => {
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Letra"
        options={options}
        defaultValue="a"
        renderValue={(sel) => <em data-testid="valor">{sel[0]?.label}!</em>}
      />
    );
    expect(screen.getByTestId("valor")).toHaveTextContent("Alfa!");
    await user.click(screen.getByRole("combobox", { name: "Letra" }));
    await user.keyboard("g");
    expect(screen.queryByTestId("valor")).not.toBeInTheDocument();
  });

  it("multiple: reemplaza los chips por el contenido propio", () => {
    const { container } = renderKapi(
      <KapiSelect
        aria-label="Letras"
        multiple
        options={options}
        defaultValue={["a", "c"]}
        renderValue={(sel) => <span data-testid="valor">{sel.length} elegidas</span>}
      />
    );
    expect(screen.getByTestId("valor")).toHaveTextContent("2 elegidas");
    expect(container.querySelector(".kapisel__chip")).toBeNull();
  });

  it("sin valor muestra el placeholder y no llama a renderValue", () => {
    const renderValue = vi.fn(() => "x");
    const { container } = renderKapi(
      <KapiSelect aria-label="Letra" options={options} renderValue={renderValue} />
    );
    expect(renderValue).not.toHaveBeenCalled();
    expect(container.querySelector(".kapisel__placeholder")).toHaveTextContent("Seleccionar…");
  });

  it("sin renderValue, multiple sigue dibujando chips (comportamiento previo)", async () => {
    const { container } = renderKapi(
      <KapiSelect aria-label="Letras" multiple options={options} defaultValue={["a", "c"]} />
    );
    expect(container.querySelectorAll(".kapisel__chip")).toHaveLength(2);
    expect(await axe(container)).toHaveNoViolations();
  });
});
