import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiChecklist, type KapiChecklistItem } from "./KapiChecklist";

const ITEMS: KapiChecklistItem[] = [
  { id: "a", label: "Expediente" },
  { id: "b", label: "Nombre" },
  { id: "c", label: "Creación", disabled: true },
  { id: "d", label: "Estado" },
  { id: "e", label: "Área" }
];

const Harness = ({
  initial = [],
  onChange,
  ...props
}: {
  initial?: string[];
  onChange?: (v: string[]) => void;
} & Partial<Parameters<typeof KapiChecklist>[0]>) => {
  const [value, setValue] = useState<string[]>(initial);
  return (
    <KapiChecklist
      label="Columnas"
      items={ITEMS}
      value={value}
      onChange={(v) => {
        setValue(v);
        onChange?.(v);
      }}
      {...props}
    />
  );
};

const option = (name: string) => screen.getByRole("option", { name });
const selectedNames = () =>
  screen
    .getAllByRole("option")
    .filter((o) => o.getAttribute("aria-selected") === "true")
    .map((o) => o.textContent);

describe("KapiChecklist", () => {
  it("click alterna y emite los ids en el orden de los ítems", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness onChange={onChange} />);
    expect(screen.getByRole("listbox", { name: "Columnas" })).toHaveAttribute("aria-multiselectable", "true");
    await user.click(option("Estado"));
    await user.click(option("Expediente"));
    expect(onChange).toHaveBeenLastCalledWith(["a", "d"]);
    await user.click(option("Estado"));
    expect(onChange).toHaveBeenLastCalledWith(["a"]);
  });

  it("Shift + click marca el tramo desde el último alternado y saltea los deshabilitados", async () => {
    const { user } = renderKapi(<Harness />);
    await user.click(option("Expediente"));
    await user.keyboard("{Shift>}");
    await user.click(option("Área"));
    await user.keyboard("{/Shift}");
    expect(selectedNames()).toEqual(["Expediente", "Nombre", "Estado", "Área"]);
    expect(option("Creación")).toHaveAttribute("aria-selected", "false");
  });

  it("Shift + click sobre un marcado desmarca el tramo entero", async () => {
    const { user } = renderKapi(<Harness initial={["a", "b", "d", "e"]} />);
    await user.click(option("Nombre"));
    await user.click(option("Nombre"));
    await user.keyboard("{Shift>}");
    await user.click(option("Área"));
    await user.keyboard("{/Shift}");
    expect(selectedNames()).toEqual(["Expediente"]);
  });

  it("rangeSelect={false} ignora Shift", async () => {
    const { user } = renderKapi(<Harness rangeSelect={false} />);
    await user.click(option("Expediente"));
    await user.keyboard("{Shift>}");
    await user.click(option("Área"));
    await user.keyboard("{/Shift}");
    expect(selectedNames()).toEqual(["Expediente", "Área"]);
  });

  it("teclado: flechas saltean deshabilitados, Espacio alterna, Shift + flecha extiende y Ctrl+A marca todo", async () => {
    const { user } = renderKapi(<Harness />);
    const list = screen.getByRole("listbox");
    await user.tab();
    expect(list).toHaveFocus();
    expect(list).toHaveAttribute("aria-activedescendant", option("Expediente").id);
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(list).toHaveAttribute("aria-activedescendant", option("Estado").id);
    await user.keyboard(" ");
    expect(selectedNames()).toEqual(["Estado"]);
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(selectedNames()).toEqual(["Estado", "Área"]);
    await user.keyboard("{Control>}a{/Control}");
    expect(selectedNames()).toEqual(["Expediente", "Nombre", "Estado", "Área"]);
    await user.keyboard("{Control>}a{/Control}");
    expect(selectedNames()).toEqual([]);
  });

  it("Shift + Espacio marca el tramo desde el ancla", async () => {
    const { user } = renderKapi(<Harness />);
    await user.tab();
    await user.keyboard(" {End}{Shift>} {/Shift}");
    expect(selectedNames()).toEqual(["Expediente", "Nombre", "Estado", "Área"]);
  });

  it("buscador: aparece con más de 7 ítems, filtra sin acentos y tipear en la lista escribe en él", async () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ id: `i${i}`, label: `Ítem ${i}` }));
    const { user, rerender } = renderKapi(<KapiChecklist label="Lista" items={ITEMS} />);
    expect(screen.queryByRole("searchbox")).toBeNull();
    rerender(<KapiChecklist label="Lista" items={[...many, { id: "x", label: "Creación" }]} />);
    const search = screen.getByRole("searchbox", { name: "Buscar en la lista" });
    await user.type(search, "creacion");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Creación"]);
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toHaveFocus();
    await user.keyboard("z");
    expect(search).toHaveFocus();
    expect(search).toHaveValue("creacionz");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Sin coincidencias");
  });

  it("query controlada filtra sin buscador propio (para un buscador compartido)", () => {
    renderKapi(<KapiChecklist label="Lista" items={ITEMS} query="nom" searchable={false} />);
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Nombre"]);
  });

  it("selectAll actúa solo sobre lo visible y respeta los deshabilitados", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness selectAll searchable query="n" onChange={onChange} />);
    // "n": Expediente, Nombre y Creación (deshabilitado); Estado y Área quedan afuera.
    await user.click(screen.getByRole("button", { name: "Marcar todo" }));
    expect(onChange).toHaveBeenLastCalledWith(["a", "b"]);
    expect(screen.getByRole("button", { name: "Marcar todo" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Desmarcar todo" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("no controlado: defaultValue y disabled", async () => {
    const onChange = vi.fn();
    const { user, rerender } = renderKapi(
      <KapiChecklist aria-label="Lista" items={ITEMS} defaultValue={["b"]} onChange={onChange} />
    );
    await user.click(option("Área"));
    expect(onChange).toHaveBeenLastCalledWith(["b", "e"]);
    expect(
      within(screen.getByRole("listbox", { name: "Lista" })).getByRole("option", { name: "Área" })
    ).toHaveAttribute("aria-selected", "true");
    rerender(
      <KapiChecklist aria-label="Lista" items={ITEMS} defaultValue={["b"]} onChange={onChange} disabled />
    );
    await user.click(option("Expediente"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("sin violaciones de axe", async () => {
    const { container } = renderKapi(<Harness selectAll searchable initial={["a"]} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiChecklist · chips y plegado", () => {
  const MANY = ["Uno", "Dos", "Tres", "Cuatro", "Cinco", "Seis"].map((label) => ({ id: label, label }));

  it("layout chips marca con click y se recorre también con izquierda y derecha", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(<Harness layout="chips" onChange={onChange} />);
    expect(container.querySelector(".kapi-checklist--chips")).not.toBeNull();
    await user.click(option("Expediente"));
    expect(onChange).toHaveBeenLastCalledWith(["a"]);
    await user.keyboard("{ArrowRight} ");
    expect(onChange).toHaveBeenLastCalledWith(["a", "b"]);
  });

  it("sin chips, izquierda y derecha no mueven", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness onChange={onChange} />);
    await user.click(option("Expediente"));
    await user.keyboard("{ArrowRight} ");
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("collapse esconde el resto, dice cuántos están marcados y los despliega", async () => {
    const { user, container } = renderKapi(<Harness items={MANY} collapse={2} initial={["Seis"]} />);
    expect(screen.getAllByRole("option")).toHaveLength(2);
    const more = screen.getByRole("button", { name: "Ver 4 más (1 marcado)" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    expect(await axe(container)).toHaveNoViolations();
    await user.click(more);
    expect(screen.getAllByRole("option")).toHaveLength(6);
    await user.click(screen.getByRole("button", { name: "Ver menos" }));
    expect(screen.getAllByRole("option")).toHaveLength(2);
  });

  it("marcar un ítem a la vista conserva los marcados que están plegados", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness items={MANY} collapse={2} initial={["Seis"]} onChange={onChange} />);
    await user.click(option("Uno"));
    expect(onChange).toHaveBeenLastCalledWith(["Uno", "Seis"]);
  });

  it("buscar muestra todas las coincidencias y saca el botón", async () => {
    const { user } = renderKapi(<Harness items={MANY} collapse={2} searchable />);
    await user.type(screen.getByRole("searchbox"), "s");
    expect(screen.getAllByRole("option").length).toBe(3);
    expect(screen.queryByRole("button", { name: /^Ver/ })).toBeNull();
  });

  it("Marcar todo alcanza a los plegados", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness items={MANY} collapse={2} selectAll onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Marcar todo" }));
    expect(onChange.mock.lastCall?.[0]).toHaveLength(6);
  });

  it("no pliega por un solo ítem de diferencia", () => {
    renderKapi(<Harness items={MANY} collapse={5} />);
    expect(screen.getAllByRole("option")).toHaveLength(6);
    expect(screen.queryByRole("button", { name: /^Ver/ })).toBeNull();
  });
});
