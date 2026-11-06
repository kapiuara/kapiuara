import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { axe } from "../../test/axe";
import { KapiSelect, type KapiSelectRenderContext } from "./KapiSelect";
import { KapiInputGroup } from "./KapiInputGroup";
import { SELECT_AUTO_VIRTUAL_THRESHOLD } from "./selectLogic";

const pad = (n: number) => String(n).padStart(4, "0");
const many = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ value: `o${i}`, label: `Opción ${pad(i)}` }));
const thousand = many(1000);
thousand[800] = { value: "o800", label: "Zeta" };

const open = async (user: ReturnType<typeof renderKapi>["user"], name = "Lista") => {
  const combo = screen.getByRole("combobox", { name });
  await user.click(combo);
  return combo;
};

describe("KapiSelect: menú virtual automático (DOM)", () => {
  it("sin `virtual`, una lista de 1.000 opciones sólo monta la ventana visible", async () => {
    const { user, baseElement } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} options={thousand} />
    );
    await open(user);
    const opts = screen.getAllByRole("option");
    expect(opts.length).toBeGreaterThan(5);
    expect(opts.length).toBeLessThan(30);
    expect(opts[0]).toHaveAttribute("aria-setsize", "1000");
    expect(opts[0]).toHaveAttribute("aria-posinset", "1");
    expect(screen.getByRole("listbox")).toHaveClass("kapisel__list--virtual");
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it("hasta el umbral el menú es el de siempre: todas las opciones, sin atributos de la ventana", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} options={many(SELECT_AUTO_VIRTUAL_THRESHOLD)} />
    );
    await open(user);
    const listbox = screen.getByRole("listbox");
    const opts = within(listbox).getAllByRole("option");
    expect(opts).toHaveLength(SELECT_AUTO_VIRTUAL_THRESHOLD);
    expect(listbox).toHaveClass("kapisel__list");
    expect(listbox).not.toHaveClass("kapisel__list--virtual");
    // Sólo las opciones como hijos directos: sin rellenos de la ventana virtual.
    expect(listbox.children).toHaveLength(SELECT_AUTO_VIRTUAL_THRESHOLD);
    for (const opt of [opts[0]!, opts[opts.length - 1]!]) {
      expect(opt).not.toHaveAttribute("aria-setsize");
      expect(opt).not.toHaveAttribute("aria-posinset");
      expect(opt).not.toHaveAttribute("data-vindex");
    }
  });

  it("`virtual={false}` lo apaga: se montan las 1.000 opciones", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} virtual={false} options={thousand} />
    );
    await open(user);
    const opts = screen.getAllByRole("option");
    expect(opts).toHaveLength(1000);
    expect(opts[0]).not.toHaveAttribute("aria-setsize");
  });

  it("`virtual` explícito sigue virtualizando aunque la lista sea corta", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} virtual options={many(50)} />
    );
    await open(user);
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-setsize", "50");
  });

  it("teclado en la lista automática: End trae la última opción y la nombra en aria-activedescendant", async () => {
    const { user } = renderKapi(<KapiSelect aria-label="Lista" searchable={false} options={thousand} />);
    const combo = screen.getByRole("combobox", { name: "Lista" });
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(combo).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Opción 0000" }).id
    );
    await user.keyboard("{ArrowDown}");
    expect(combo).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Opción 0001" }).id
    );
    await user.keyboard("{End}");
    const last = screen.getByRole("option", { name: "Opción 0999" });
    expect(last).toHaveAttribute("aria-posinset", "1000");
    expect(combo).toHaveAttribute("aria-activedescendant", last.id);
    expect(screen.queryByRole("option", { name: "Opción 0000" })).toBeNull();
    await user.keyboard("{Enter}");
    expect(combo).toHaveTextContent("Opción 0999");
  });

  it("typeahead en la lista automática: salta a una opción que no estaba montada", async () => {
    const { user } = renderKapi(<KapiSelect aria-label="Lista" searchable={false} options={thousand} />);
    const combo = screen.getByRole("combobox", { name: "Lista" });
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(screen.queryByRole("option", { name: "Zeta" })).toBeNull();
    await user.keyboard("z");
    expect(combo).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Zeta" }).id);
  });

  it("al abrir con un valor lejano, esa opción queda montada, elegida y activa", async () => {
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} options={thousand} defaultValue="o900" />
    );
    const combo = await open(user);
    const opt = screen.getByRole("option", { name: "Opción 0900" });
    expect(opt).toHaveAttribute("aria-selected", "true");
    expect(combo).toHaveAttribute("aria-activedescendant", opt.id);
  });

  it("la búsqueda que deja la lista bajo el umbral vuelve al menú de siempre, y al borrarla se virtualiza de nuevo", async () => {
    const { user } = renderKapi(<KapiSelect aria-label="Lista" options={thousand} />);
    await open(user);
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-setsize", "1000");
    // "099" deja Opción 0099 y 0990…0999: 11 opciones.
    await user.keyboard("099");
    const narrowed = screen.getAllByRole("option");
    expect(narrowed).toHaveLength(11);
    expect(narrowed[0]).not.toHaveAttribute("aria-setsize");
    expect(screen.getByRole("listbox")).not.toHaveClass("kapisel__list--virtual");
    await user.keyboard("{Backspace}{Backspace}{Backspace}");
    const again = screen.getAllByRole("option");
    expect(again.length).toBeLessThan(30);
    expect(again[0]).toHaveAttribute("aria-setsize", "1000");
  });

  it("multiple en la lista automática: marcar y desmarcar sigue emitiendo la selección", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect aria-label="Lista" searchable={false} multiple options={thousand} onChange={onChange} />
    );
    await open(user);
    const listbox = screen.getByRole("listbox");
    await user.click(within(listbox).getByRole("option", { name: "Opción 0001" }));
    await user.click(within(listbox).getByRole("option", { name: "Opción 0003" }));
    expect(onChange).toHaveBeenLastCalledWith(["o1", "o3"]);
    expect(within(listbox).getByRole("option", { name: "Opción 0003" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await user.click(within(listbox).getByRole("option", { name: "Opción 0001" }));
    expect(onChange).toHaveBeenLastCalledWith(["o3"]);
  });

  describe("casos que NO se virtualizan solos (el menú virtual no es equivalente)", () => {
    it("con `renderOption` (filas de alto propio) se montan todas", async () => {
      const { user } = renderKapi(
        <KapiSelect
          aria-label="Lista"
          searchable={false}
          options={thousand}
          renderOption={(opt: { label: string }, _ctx: KapiSelectRenderContext) => <em>{opt.label}</em>}
        />
      );
      await open(user);
      expect(screen.getAllByRole("option")).toHaveLength(1000);
    });

    it("`renderOption` con `virtual` explícito sí virtualiza (como antes)", async () => {
      const { user } = renderKapi(
        <KapiSelect
          aria-label="Lista"
          searchable={false}
          virtual
          options={thousand}
          renderOption={(opt) => <em>{opt.label}</em>}
        />
      );
      await open(user);
      expect(screen.getAllByRole("option").length).toBeLessThan(30);
    });

    it('con `variant="chip"` (el menú toma el ancho de sus opciones) se montan todas', async () => {
      const { user } = renderKapi(
        <KapiSelect aria-label="Lista" variant="chip" options={thousand} defaultValue="o1" />
      );
      await open(user);
      expect(screen.getAllByRole("option")).toHaveLength(1000);
    });

    it("dentro de un `KapiInputGroup` (mismo menú a lo ancho de sus opciones) se montan todas", async () => {
      const { user } = renderKapi(
        <KapiInputGroup>
          <KapiSelect aria-label="Lista" searchable={false} options={thousand} />
        </KapiInputGroup>
      );
      await open(user);
      expect(screen.getAllByRole("option")).toHaveLength(1000);
    });
  });
});
