import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSelectMenu, type KapiSelectMenuProps } from "./KapiSelectMenu";
import { indexEntries, type KapiSelectEntry, type KapiSelectOption } from "./selectLogic";

const ENTRIES: KapiSelectEntry[] = [
  { value: "ar", label: "Argentina" },
  {
    label: "Vecinos",
    options: [
      { value: "uy", label: "Uruguay" },
      { value: "cl", label: "Chile", disabled: true }
    ]
  }
];
const CREATE: KapiSelectOption = { value: "nuevo", label: "Crear «Perú»" };

/* El menú solo dibuja: el teclado y `aria-activedescendant` los maneja `KapiSelect`. Acá se prueba
   lo que el menú le promete al control (ids, roles, estados) y cómo avisa la elección. */
const renderMenu = (props: Partial<KapiSelectMenuProps<unknown>> = {}) => {
  const root = document.createElement("div");
  root.className = "kapi";
  document.body.appendChild(root);
  const onChoose = vi.fn();
  const onHover = vi.fn();
  const utils = renderKapi(
    <KapiSelectMenu
      root={root}
      ref={null}
      side="bottom"
      hug={false}
      style={{}}
      listboxId="lb"
      optionId={(i) => `lb-opt-${i}`}
      multiple={false}
      aria-label="País"
      rows={indexEntries(ENTRIES)}
      createRow={null}
      createIndex={3}
      loading={false}
      empty={false}
      message={null}
      active={0}
      values={["uy"]}
      renderOption={undefined}
      query=""
      virtual={false}
      onHover={onHover}
      onChoose={onChoose}
      {...props}
    />
  );
  return { ...utils, root, onChoose, onHover };
};

describe("KapiSelectMenu (DOM): roles y estados", () => {
  it("es un listbox nombrado, con grupos y los estados de cada opción", async () => {
    const { root } = renderMenu();
    const listbox = screen.getByRole("listbox", { name: "País" });
    expect(listbox).toHaveAttribute("id", "lb");
    expect(listbox).not.toHaveAttribute("aria-multiselectable");
    expect(within(listbox).getByRole("group", { name: "Vecinos" })).toBeInTheDocument();
    const options = within(listbox).getAllByRole("option");
    expect(options.map((o) => o.id)).toEqual(["lb-opt-0", "lb-opt-1", "lb-opt-2"]);
    expect(screen.getByRole("option", { name: "Uruguay" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("option", { name: "Argentina" })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByRole("option", { name: "Chile" })).toHaveAttribute("aria-disabled", "true");
    expect(options[0]).toHaveClass("kapisel__opt--active");
    expect(await axe(root)).toHaveNoViolations();
  });

  it("con `multiple` el listbox se declara multiselección", () => {
    renderMenu({ multiple: true });
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
  });

  it("la fila de crear va última con su índice", () => {
    renderMenu({ createRow: CREATE });
    const options = screen.getAllByRole("option");
    expect(options.at(-1)).toHaveAccessibleName("Crear «Perú»");
    expect(options.at(-1)).toHaveAttribute("id", "lb-opt-3");
  });

  it("cargando, la lista se oculta y el mensaje se anuncia como estado", async () => {
    const { root } = renderMenu({ loading: true, message: "Cargando…" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    expect(await axe(root)).toHaveNoViolations();
  });

  it("el menú virtual numera las opciones con `aria-setsize`/`aria-posinset`", () => {
    renderMenu({ virtual: true, createRow: CREATE });
    const uy = screen.getByRole("option", { name: "Uruguay" });
    expect(uy).toHaveAttribute("aria-setsize", "4");
    expect(uy).toHaveAttribute("aria-posinset", "2");
  });
});

describe("KapiSelectMenu (DOM): puntero", () => {
  it("el click elige con el estado de Shift y el mousedown no roba el foco", () => {
    const { onChoose } = renderMenu();
    const ar = screen.getByRole("option", { name: "Argentina" });
    expect(fireEvent.mouseDown(ar)).toBe(false);
    fireEvent.click(ar, { shiftKey: true });
    expect(onChoose).toHaveBeenCalledWith(ENTRIES[0], true);
  });

  it("pasar el puntero activa la opción, salvo si ya está activa o deshabilitada", () => {
    const { onHover } = renderMenu();
    fireEvent.mouseMove(screen.getByRole("option", { name: "Argentina" }));
    fireEvent.mouseMove(screen.getByRole("option", { name: "Chile" }));
    expect(onHover).not.toHaveBeenCalled();
    fireEvent.mouseMove(screen.getByRole("option", { name: "Uruguay" }));
    expect(onHover).toHaveBeenCalledWith(1);
  });
});
