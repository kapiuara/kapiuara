import { screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";

type Row = { id: number; name: string };
const rows: Row[] = [
  { id: 1, name: "Ana" },
  { id: 2, name: "Luis" }
];
const columns = [{ key: "name" as const, label: "Nombre", sortable: true }];
const width = (px: number) =>
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => px);
const table = <KapiTable columns={columns} rows={rows} mobileCards selectable columnToggle exportCsv />;

afterEach(() => vi.restoreAllMocks());

describe("card mode tools", () => {
  it("narrow: select all, sort and tools share the toolbar, each drawn once", async () => {
    width(366);
    const { container, user } = renderKapi(table);
    const bar = within(container.querySelector<HTMLElement>(".kapi-tabletools")!);
    expect(bar.getByRole("combobox", { name: "Ordenar por" })).toBeInTheDocument();
    expect(bar.getByRole("button", { name: "Columnas" })).toBeInTheDocument();
    const all = bar.getByRole("checkbox");
    expect(screen.getAllByRole("checkbox")).toHaveLength(rows.length + 1);
    expect(screen.getAllByRole("combobox")).toHaveLength(1);
    await user.click(all);
    for (const box of screen.getAllByRole("checkbox")) expect(box).toBeChecked();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("wide: select all stays in the table head", () => {
    width(900);
    const { container } = renderKapi(table);
    expect(within(container.querySelector("thead")!).getByRole("checkbox")).toBeInTheDocument();
    expect(container.querySelector(".kapi-tabletools input")).toBeNull();
  });

  it("narrow with nothing to select, sort or do: no empty toolbar", () => {
    width(366);
    const { container } = renderKapi(
      <KapiTable columns={[{ key: "name", label: "Nombre" }]} rows={rows} mobileCards />
    );
    expect(container.querySelector(".kapi-tabletools")).toBeNull();
  });

  it("without cards the width changes nothing", () => {
    width(366);
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} selectable columnToggle />);
    expect(within(container.querySelector("thead")!).getByRole("checkbox")).toBeInTheDocument();
  });
});
