import { screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTableToolbar } from "./KapiTableToolbar";
import { DEFAULT_TABLE_LABELS } from "./tableLabels";
import type { KapiTableColumn, KapiTableContext } from "./tableTypes";

type Row = { id: string; name: string; career: string };
const COLUMNS: KapiTableColumn<Row>[] = [
  { key: "id", label: "Legajo", hideable: false },
  { key: "name", label: "Nombre" },
  { key: "career", label: "Carrera" }
];
type ToolbarProps = ComponentProps<typeof KapiTableToolbar<Row, "id">>;

/* La tabla le pasa todo el estado: acá se monta la barra sola, con lo mínimo apagado. */
const renderToolbar = (props: Partial<ToolbarProps> = {}) => {
  const onRun = vi.fn();
  const utils = renderKapi(
    <KapiTableToolbar<Row, "id">
      text={DEFAULT_TABLE_LABELS}
      filterable={false}
      filter={{ text: "", column: null }}
      onFilterChange={() => {}}
      visibleColumns={COLUMNS}
      manualFilter={false}
      filterDebounce={0}
      filterColumnSelect
      shownCount={3}
      totalCount={3}
      content={undefined}
      toolbarActions={undefined}
      isPending={() => false}
      context={() => ({}) as KapiTableContext<Row, "id">}
      onRun={onRun}
      refresh={undefined}
      refreshing={false}
      onExportCsv={undefined}
      onExportXlsx={undefined}
      columns={COLUMNS}
      columnToggle={false}
      columnPinning={false}
      visibility={{}}
      onShownColumnsChange={() => {}}
      pinned={{ left: [], right: [] }}
      onPinnedChange={() => {}}
      {...props}
    />
  );
  return { ...utils, onRun };
};

describe("KapiTableToolbar (DOM): qué dibuja", () => {
  it("sin nada que mostrar no deja un contenedor vacío", () => {
    const { container } = renderToolbar({ content: null });
    expect(container).toBeEmptyDOMElement();
  });

  it("recargar y exportar son botones nombrados; recargando avisa `aria-busy`", async () => {
    const refresh = vi.fn();
    const onExportCsv = vi.fn();
    const { user, container } = renderToolbar({ refresh, refreshing: true, onExportCsv });
    const reload = screen.getByRole("button", { name: "Recargar" });
    expect(reload).toHaveAttribute("aria-busy", "true");
    await user.click(reload);
    await user.click(screen.getByRole("button", { name: "Exportar CSV" }));
    expect(refresh).toHaveBeenCalledOnce();
    expect(onExportCsv).toHaveBeenCalledOnce();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("una acción directa corre su handler; deshabilitada (por función) no", async () => {
    const onAction = vi.fn();
    const { user, onRun } = renderToolbar({
      toolbarActions: [
        { id: "alta", label: "Alta", onAction },
        { id: "baja", label: "Baja", onAction, disabled: () => true }
      ]
    });
    await user.click(screen.getByRole("button", { name: "Alta" }));
    expect(onRun).toHaveBeenCalledWith("alta", onAction);
    expect(screen.getByRole("button", { name: "Baja" })).toBeDisabled();
  });

  it("una acción con `items` abre un menú y elige con el teclado", async () => {
    const pdf = vi.fn();
    const { user, onRun } = renderToolbar({
      toolbarActions: [{ id: "exp", label: "Exportar", items: [{ id: "pdf", label: "PDF", onAction: pdf }] }]
    });
    const button = screen.getByRole("button", { name: "Exportar" });
    expect(button).toHaveAttribute("aria-haspopup", "menu");
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("menu", { name: "Exportar" });
    expect(within(menu).getByRole("menuitem", { name: "PDF" })).toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(onRun).toHaveBeenCalledWith("exp", pdf);
  });
});

describe("KapiTableToolbar (DOM): panel Columnas", () => {
  it("abre un diálogo nombrado, enfoca la lista y Escape devuelve el foco al botón", async () => {
    const { user, container } = renderToolbar({ columnToggle: true });
    const button = screen.getByRole("button", { name: "Columnas" });
    expect(button).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    const dialog = screen.getByRole("dialog", { name: "Columnas" });
    // Legajo no se puede ocultar: no aparece en la lista.
    expect(within(dialog).queryByText("Legajo")).toBeNull();
    expect(within(dialog).getByRole("listbox")).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
  });

  it("con fijado suma las listas de cada lado", async () => {
    const { user } = renderToolbar({ columnToggle: true, columnPinning: true });
    await user.click(screen.getByRole("button", { name: "Columnas" }));
    const dialog = screen.getByRole("dialog", { name: "Columnas" });
    expect(within(dialog).getByText("Fijar a la izquierda")).toBeInTheDocument();
    expect(within(dialog).getByText("Fijar a la derecha")).toBeInTheDocument();
  });

  it("con más de 6 columnas suma un buscador, que recibe el foco y baja a la lista con la flecha", async () => {
    // Claves fuera del tipo de fila a propósito: la barra solo usa `key` y `label` de cada columna.
    const many = Array.from(
      { length: 7 },
      (_, i) => ({ key: `col${i}`, label: `Columna ${i + 1}` }) as unknown as KapiTableColumn<Row>
    );
    const { user } = renderToolbar({ columnToggle: true, columns: many });
    await user.click(screen.getByRole("button", { name: "Columnas" }));
    const search = screen.getByRole("searchbox", { name: "Buscar columna" });
    expect(search).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toHaveFocus();
  });
});
