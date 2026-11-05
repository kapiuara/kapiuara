import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiSelect } from "./KapiSelect";

const options = [
  { value: "act", label: "Activa" },
  { value: "baja", label: "Baja" }
];

describe("KapiSelect allOption (DOM)", () => {
  it("con value null muestra «Todas» en lugar del placeholder y la ofrece primera en el menú", async () => {
    const onChange = vi.fn();
    const { container, user } = renderKapi(
      <KapiSelect
        aria-label="Estado"
        searchable={false}
        placeholder="Estado…"
        allOption
        options={options}
        value={null}
        onChange={onChange}
      />
    );
    const combo = screen.getByRole("combobox", { name: "Estado" });
    expect(combo).toHaveTextContent("Todas");
    expect(combo).not.toHaveTextContent("Estado…");
    await user.click(combo);
    const opts = screen.getAllByRole("option");
    expect(opts.map((o) => o.textContent)).toEqual(["Todas", "Activa", "Baja"]);
    expect(opts[0]).toHaveAttribute("aria-selected", "true");
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("option", { name: "Baja" }));
    expect(onChange).toHaveBeenLastCalledWith("baja");
  });

  it("elegir «Todas» emite null y vuelve a mostrarla (no controlado)", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Estado"
        searchable={false}
        allOption
        options={options}
        defaultValue="act"
        onChange={onChange}
      />
    );
    const combo = screen.getByRole("combobox", { name: "Estado" });
    expect(combo).toHaveTextContent("Activa");
    await user.click(combo);
    await user.click(screen.getByRole("option", { name: "Todas" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(combo).toHaveTextContent("Todas");
  });

  it("un string cambia el texto; el registro de textos (clave select.all) también", () => {
    renderKapi(
      <>
        <KapiSelect
          aria-label="Dependencia"
          searchable={false}
          allOption="Todas mis dependencias"
          options={options}
        />
        <KapiLocaleProvider labels={{ select: { all: "Todos" } }}>
          <KapiSelect aria-label="Convenio" searchable={false} allOption options={options} />
        </KapiLocaleProvider>
      </>
    );
    expect(screen.getByRole("combobox", { name: "Dependencia" })).toHaveTextContent("Todas mis dependencias");
    expect(screen.getByRole("combobox", { name: "Convenio" })).toHaveTextContent("Todos");
  });

  it("con «Todas» elegida no hay botón de limpiar y el form manda vacío; con valor, limpiar vuelve a «Todas»", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiSelect
        aria-label="Estado"
        searchable={false}
        allOption
        clearable
        name="estado"
        options={options}
        defaultValue={null}
        onChange={onChange}
      />
    );
    const hidden = container.querySelector<HTMLInputElement>('input[type="hidden"][name="estado"]');
    expect(hidden?.value).toBe("");
    expect(screen.queryByRole("button", { name: "Limpiar selección" })).toBeNull();
    const combo = screen.getByRole("combobox", { name: "Estado" });
    await user.click(combo);
    await user.click(screen.getByRole("option", { name: "Activa" }));
    expect(hidden?.value).toBe("act");
    await user.click(screen.getByRole("button", { name: "Limpiar selección" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(combo).toHaveTextContent("Todas");
    expect(hidden?.value).toBe("");
  });

  it("sin allOption no cambia nada: null muestra el placeholder y el menú solo trae las opciones", async () => {
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Estado"
        searchable={false}
        placeholder="Estado…"
        options={options}
        value={null}
      />
    );
    const combo = screen.getByRole("combobox", { name: "Estado" });
    expect(combo).toHaveTextContent("Estado…");
    await user.click(combo);
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Activa", "Baja"]);
  });
});
