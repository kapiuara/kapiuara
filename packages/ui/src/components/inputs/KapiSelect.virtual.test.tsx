import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { axe } from "../../test/axe";
import { KapiSelect } from "./KapiSelect";
import { flattenMenuRows, indexEntries } from "./selectLogic";

const pad = (n: number) => String(n).padStart(4, "0");
const many = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ value: `o${i}`, label: `Opción ${pad(i)}` }));
const bigList = [...many(5000)];
bigList[4000] = { value: "o4000", label: "Zeta" };

describe("flattenMenuRows", () => {
  it("aplana títulos de grupo y opciones, con la fila de cada opción navegable", () => {
    const rows = indexEntries([
      { value: "a", label: "A" },
      {
        label: "G",
        options: [
          { value: "b", label: "B" },
          { value: "c", label: "C" }
        ]
      }
    ]);
    const flat = flattenMenuRows(rows, { value: "new", label: "Crear" }, 3);
    expect(flat.rows.map((r) => r.kind)).toEqual(["option", "header", "option", "option", "option"]);
    expect(flat.rowOf).toEqual([0, 2, 3, 4]);
    expect(new Set(flat.rows.map((r) => r.key)).size).toBe(5);
  });
});

describe("KapiSelect virtual (DOM)", () => {
  // Por encima de 200 opciones el menú se virtualiza solo (ver KapiSelect.autoVirtual.test.tsx).
  it("sin virtual y hasta 200 opciones dibuja todas, sin aria-setsize (sin cambios)", async () => {
    const { user } = renderKapi(<KapiSelect aria-label="Lista" searchable={false} options={many(200)} />);
    await user.click(screen.getByRole("combobox", { name: "Lista" }));
    const opts = screen.getAllByRole("option");
    expect(opts).toHaveLength(200);
    expect(opts[0]).not.toHaveAttribute("aria-setsize");
  });

  it("virtual={false} dibuja todas las opciones aunque sean más de 200, sin aria-setsize", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} virtual={false} options={many(300)} />
    );
    await user.click(screen.getByRole("combobox", { name: "Lista" }));
    const opts = screen.getAllByRole("option");
    expect(opts).toHaveLength(300);
    expect(opts[0]).not.toHaveAttribute("aria-setsize");
  });

  it("sin virtual y con grupos, las opciones no llevan atributos de la ventana virtual", async () => {
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Fruta"
        options={[
          {
            label: "Frutas",
            options: [
              { value: "a", label: "Manzana" },
              { value: "b", label: "Pera" }
            ]
          },
          {
            label: "Verduras",
            options: [
              { value: "c", label: "Papa" },
              { value: "d", label: "Zapallo" }
            ]
          }
        ]}
      />
    );
    await user.click(screen.getByRole("combobox", { name: "Fruta" }));
    for (const opt of screen.getAllByRole("option")) {
      expect(opt).not.toHaveAttribute("aria-setsize");
      expect(opt).not.toHaveAttribute("aria-posinset");
      expect(opt).not.toHaveAttribute("data-vindex");
    }
  });

  it("virtual: sólo una ventana de opciones en el DOM, con aria-setsize/aria-posinset", async () => {
    const { user, baseElement } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} virtual options={bigList} />
    );
    await user.click(screen.getByRole("combobox", { name: "Lista" }));
    const opts = screen.getAllByRole("option");
    expect(opts.length).toBeGreaterThan(5);
    expect(opts.length).toBeLessThan(30);
    expect(opts[0]).toHaveAttribute("aria-setsize", "5000");
    expect(opts[0]).toHaveAttribute("aria-posinset", "1");
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it("virtual: End lleva a la última opción, la dibuja y la nombra en aria-activedescendant", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} virtual options={bigList} />
    );
    const combo = screen.getByRole("combobox", { name: "Lista" });
    await user.tab();
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{End}");
    const last = screen.getByRole("option", { name: "Opción 4999" });
    expect(last).toHaveAttribute("aria-posinset", "5000");
    expect(combo).toHaveAttribute("aria-activedescendant", last.id);
    expect(screen.queryByRole("option", { name: "Opción 0000" })).toBeNull();
    await user.keyboard("{Enter}");
    expect(combo).toHaveTextContent("Opción 4999");
  });

  it("virtual: el typeahead salta a una opción no dibujada", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} virtual options={bigList} />
    );
    const combo = screen.getByRole("combobox", { name: "Lista" });
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(screen.queryByRole("option", { name: "Zeta" })).toBeNull();
    await user.keyboard("z");
    const zeta = screen.getByRole("option", { name: "Zeta" });
    expect(combo).toHaveAttribute("aria-activedescendant", zeta.id);
  });

  it("virtual: al abrir con un valor lejano, esa opción queda dibujada y activa", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} virtual options={bigList} defaultValue="o4500" />
    );
    const combo = screen.getByRole("combobox", { name: "Lista" });
    await user.click(combo);
    const opt = screen.getByRole("option", { name: "Opción 4500" });
    expect(opt).toHaveAttribute("aria-selected", "true");
    expect(combo).toHaveAttribute("aria-activedescendant", opt.id);
  });

  it("virtual con grupos: las opciones quedan dentro de su role=group", async () => {
    const groups = Array.from({ length: 50 }, (_, g) => ({
      label: `Grupo ${g}`,
      options: Array.from({ length: 100 }, (_, i) => ({ value: `g${g}-${i}`, label: `G${g} opción ${i}` }))
    }));
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} virtual options={groups} />
    );
    await user.tab();
    await user.keyboard("{ArrowDown}{End}");
    const last = screen.getByRole("option", { name: "G49 opción 99" });
    expect(last.closest('[role="group"]')).toHaveAttribute("aria-label", "Grupo 49");
    expect(last).toHaveAttribute("aria-setsize", "5000");
    expect(screen.queryByRole("group", { name: "Grupo 0" })).toBeNull();
  });

  it("virtual + multiple: Shift + click marca el tramo", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Lista"
        searchable={false}
        multiple
        virtual
        options={bigList}
        onChange={onChange}
      />
    );
    await user.click(screen.getByRole("combobox", { name: "Lista" }));
    const listbox = screen.getByRole("listbox");
    await user.click(within(listbox).getByRole("option", { name: "Opción 0001" }));
    await user.keyboard("{Shift>}");
    await user.click(within(listbox).getByRole("option", { name: "Opción 0004" }));
    await user.keyboard("{/Shift}");
    expect(onChange).toHaveBeenLastCalledWith(["o1", "o2", "o3", "o4"]);
  });

  it("virtual con búsqueda: filtrar sigue funcionando sobre todas las opciones", async () => {
    const { user } = renderKapi(<KapiSelect aria-label="Lista" virtual options={bigList} />);
    await user.click(screen.getByRole("combobox", { name: "Lista" }));
    await user.keyboard("zeta");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("option", { name: "Zeta" })).toHaveAttribute("aria-setsize", "1");
  });
});
