import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiSelect } from "./KapiSelect";
import { withUnknownValues } from "./selectLogic";

const hidden = (container: HTMLElement) => container.querySelector<HTMLInputElement>('input[type="hidden"]')!;

describe("withUnknownValues", () => {
  it("completa con una opción de respaldo (label = valor) en el orden del valor", () => {
    const known = [{ value: "b", label: "Beta" }];
    expect(withUnknownValues(known, ["a", "b"])).toEqual([{ value: "a", label: "a" }, known[0]]);
  });

  it("con todos los valores conocidos devuelve la misma lista", () => {
    const known = [{ value: "b", label: "Beta" }];
    expect(withUnknownValues(known, "b")).toBe(known);
    expect(withUnknownValues([], null)).toEqual([]);
  });

  it("la cadena vacía es «sin valor»: no inventa una opción, salvo que exista una con ese valor", () => {
    expect(withUnknownValues([], "")).toEqual([]);
    expect(withUnknownValues([], ["", "a"])).toEqual([{ value: "a", label: "a" }]);
    const none = [{ value: "", label: "Ninguna" }];
    expect(withUnknownValues(none, "")).toBe(none);
  });
});

describe("KapiSelect: valor sin opción conocida (DOM)", () => {
  it("async con valor precargado: no se ve vacío ni muestra el valor crudo, y se puede limpiar", async () => {
    const onChange = vi.fn();
    const { container, user } = renderKapi(
      <KapiSelect
        aria-label="Persona"
        name="persona"
        clearable
        value="42"
        onChange={onChange}
        loadOptions={() => Promise.resolve([{ value: "42", label: "Persona 42" }])}
      />
    );
    expect(hidden(container).value).toBe("42");
    expect(container.querySelector(".kapisel__placeholder")).toBeNull();
    // Nunca ids en pantalla: mientras la opción no se resuelve, un «…» neutro.
    expect(container.querySelector(".kapisel__single")).toHaveTextContent("…");
    expect(container.querySelector(".kapisel__single")).toHaveClass("kapisel__unresolved");
    expect(container.textContent).not.toContain("42");
    await user.click(screen.getByRole("button", { name: "Limpiar selección" }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("async con la opción del valor en `options`: muestra su label (forma documentada)", () => {
    const { container } = renderKapi(
      <KapiSelect
        aria-label="Persona"
        value="42"
        onChange={() => {}}
        options={[{ value: "42", label: "Ana Pérez" }]}
        loadOptions={() => Promise.resolve([])}
      />
    );
    expect(container.querySelector(".kapisel__single")).toHaveTextContent("Ana Pérez");
  });

  it("opciones estáticas sin la del valor: «…» y, al llegar la opción, su label", () => {
    const { container, rerender } = renderKapi(
      <KapiSelect aria-label="Tipo" value="7" onChange={() => {}} options={[]} />
    );
    expect(container.querySelector(".kapisel__single")).toHaveTextContent("…");
    expect(container.textContent).not.toContain("7");
    rerender(
      <KapiSelect
        aria-label="Tipo"
        value="7"
        onChange={() => {}}
        options={[{ value: "7", label: "Anual" }]}
      />
    );
    expect(container.querySelector(".kapisel__single")).toHaveTextContent("Anual");
  });

  it("con `loading`, un valor todavía sin opción sigue mostrando el placeholder (comportamiento previo)", () => {
    const { container } = renderKapi(
      <KapiSelect aria-label="Tipo" value="7" onChange={() => {}} options={[]} loading />
    );
    expect(container.querySelector(".kapisel__placeholder")).not.toBeNull();
    expect(container.querySelector(".kapisel__single")).toBeNull();
  });

  it('`value=""` sigue siendo vacío: placeholder, sin botón de limpiar y sin llamar a `renderValue`', () => {
    const renderValue = vi.fn(() => "x");
    const { container } = renderKapi(
      <KapiSelect
        aria-label="Sede"
        clearable
        value=""
        onChange={() => {}}
        options={[{ value: "a", label: "Alfa" }]}
        renderValue={renderValue}
      />
    );
    expect(container.querySelector(".kapisel__placeholder")).toHaveTextContent("Seleccionar…");
    expect(container.querySelector(".kapisel__single")).toBeNull();
    expect(screen.queryByRole("button", { name: "Limpiar selección" })).not.toBeInTheDocument();
    expect(renderValue).not.toHaveBeenCalled();
  });

  it("múltiple: cada valor sin opción tiene su chip y se puede quitar", () => {
    const { container } = renderKapi(
      <KapiSelect
        aria-label="Etiquetas"
        multiple
        value={["x", "y"]}
        onChange={() => {}}
        options={[{ value: "y", label: "Ye" }]}
      />
    );
    expect(container.querySelectorAll(".kapisel__chip")).toHaveLength(2);
  });
});

describe("KapiSelect: nunca el valor crudo en pantalla mientras la opción no se resuelve", () => {
  it("el chip pendiente muestra «…», no el id («11»)", () => {
    const { container } = renderKapi(
      <KapiSelect variant="chip" chipLabel="Carrera" value="11" onChange={() => {}} options={[]} />
    );
    const chip = container.querySelector(".kapisel--chip")!;
    expect(chip).toHaveClass("kapisel--pending");
    expect(chip.querySelector(".kapisel__single")).toHaveTextContent("…");
    expect(chip.textContent).not.toContain("11");
  });

  it("los valores múltiples sin opción muestran «…» en su etiqueta, y el lector oye «Cargando…»", () => {
    const { container } = renderKapi(
      <KapiSelect
        aria-label="Sedes"
        multiple
        value={["3", "9"]}
        onChange={() => {}}
        options={[{ value: "3", label: "Norte" }]}
      />
    );
    const tags = Array.from(container.querySelectorAll(".kapisel__chip-label"), (t) => t.textContent);
    expect(tags).toEqual(["Norte", "…"]);
    expect(container.querySelector(".kapisel__sr")).toHaveTextContent("Norte, Cargando…");
    expect(container.textContent).not.toContain("9");
  });

  it("`renderValue` no recibe una opción sin resolver (vería el id como label)", () => {
    const renderValue = vi.fn(() => "x");
    const { container } = renderKapi(
      <KapiSelect aria-label="Tipo" value="7" onChange={() => {}} options={[]} renderValue={renderValue} />
    );
    expect(renderValue).not.toHaveBeenCalled();
    expect(container.querySelector(".kapisel__single")).toHaveTextContent("…");
  });
});
