import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiSelect, type KapiSelectOption, type KapiSelectRenderContext } from "./KapiSelect";

const options = Array.from({ length: 150 }, (_, i) => ({ value: `o${i}`, label: `Opción ${i}` }));

/** `renderOption` que cuenta cuántas veces se dibuja cada fila. */
const counter = () => {
  const last = new Map<string, KapiSelectRenderContext>();
  const renderOption = vi.fn((opt: KapiSelectOption, ctx: KapiSelectRenderContext) => {
    last.set(opt.value, ctx);
    return opt.label;
  });
  return { renderOption, last };
};

describe("KapiSelect: filas del menú sin virtualizar (DOM)", () => {
  it("una flecha sólo vuelve a dibujar la fila que deja de ser activa y la que pasa a serlo", async () => {
    const { renderOption, last } = counter();
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} options={options} renderOption={renderOption} />
    );
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(screen.getAllByRole("option")).toHaveLength(150);
    expect(renderOption).toHaveBeenCalledTimes(150);
    renderOption.mockClear();
    await user.keyboard("{ArrowDown}");
    expect(renderOption.mock.calls.map(([opt]) => opt.value).sort()).toEqual(["o0", "o1"]);
    // El contrato de `renderOption(opt, ctx)` no cambia: la nueva activa lo sabe, la anterior también.
    expect(last.get("o1")).toEqual({ selected: false, active: true, disabled: false, query: "" });
    expect(last.get("o0")).toEqual({ selected: false, active: false, disabled: false, query: "" });
    expect(screen.getByRole("option", { name: "Opción 1" })).toHaveClass("kapisel__opt--active");
    expect(screen.getByRole("option", { name: "Opción 0" })).not.toHaveClass("kapisel__opt--active");
  });

  it("pasar el puntero por otra opción sólo vuelve a dibujar esas dos filas", async () => {
    const { renderOption } = counter();
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} options={options} renderOption={renderOption} />
    );
    await user.click(screen.getByRole("combobox", { name: "Lista" }));
    renderOption.mockClear();
    fireEvent.mouseMove(screen.getByRole("option", { name: "Opción 7" }));
    expect(renderOption.mock.calls.map(([opt]) => opt.value).sort()).toEqual(["o0", "o7"]);
    expect(screen.getByRole("combobox", { name: "Lista" })).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Opción 7" }).id
    );
  });

  it("multiple: elegir una opción vuelve a dibujar sólo las filas cuyo estado cambió", async () => {
    const { renderOption, last } = counter();
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Lista"
        searchable={false}
        multiple
        options={options}
        defaultValue={["o3"]}
        onChange={onChange}
        renderOption={renderOption}
      />
    );
    await user.click(screen.getByRole("combobox", { name: "Lista" }));
    const listbox = screen.getByRole("listbox");
    renderOption.mockClear();
    await user.click(within(listbox).getByRole("option", { name: "Opción 5" }));
    expect(onChange).toHaveBeenLastCalledWith(["o3", "o5"]);
    expect(new Set(renderOption.mock.calls.map(([opt]) => opt.value)).size).toBeLessThanOrEqual(3);
    expect(last.get("o5")).toMatchObject({ selected: true, active: true });
    expect(within(listbox).getByRole("option", { name: "Opción 5" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await user.click(within(listbox).getByRole("option", { name: "Opción 3" }));
    expect(onChange).toHaveBeenLastCalledWith(["o5"]);
    expect(within(listbox).getByRole("option", { name: "Opción 3" })).toHaveAttribute(
      "aria-selected",
      "false"
    );
  });

  it("un `renderOption` nuevo (el padre se volvió a dibujar) redibuja todas las filas con él", async () => {
    const { user, rerender } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} options={options} renderOption={(o) => o.label} />
    );
    await user.click(screen.getByRole("combobox", { name: "Lista" }));
    rerender(
      <KapiSelect
        aria-label="Lista"
        searchable={false}
        options={options}
        renderOption={(o) => o.label.toUpperCase()}
      />
    );
    expect(screen.getByRole("option", { name: "OPCIÓN 149" })).toBeInTheDocument();
  });

  it("el estado elegido de cada opción no se busca con `includes` sobre el valor por cada fila", async () => {
    const value = ["o1", "o2"];
    let scans = 0;
    const counted = new Proxy(value, {
      get: (target, key, receiver) => {
        if (key === "includes" || key === "indexOf") scans += 1;
        return Reflect.get(target, key, receiver) as unknown;
      }
    });
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} multiple options={options} value={counted} />
    );
    await user.click(screen.getByRole("combobox", { name: "Lista" }));
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(screen.getAllByRole("option", { selected: true })).toHaveLength(2);
    // Antes: una búsqueda por opción en cada render (≥ 150 × 3). Ahora ninguna depende de la cantidad de filas.
    expect(scans).toBeLessThan(10);
  });
});
