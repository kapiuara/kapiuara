import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiDataTable } from "./KapiDataTable";
import { KapiTable, type KapiTableColumn } from "./KapiTable";

/*
 * El «Ordenar por» del modo tarjeta. jsdom no aplica CSS: acá se prueba el cableado (qué se dibuja y
 * qué orden produce); que en tarjeta se vea el select y no las píldoras lo dice la hoja, que se lee
 * al final.
 */
type Row = { id: string; name: string; age: number; city: string };
const rows: Row[] = [
  { id: "1", name: "Carla", age: 41, city: "Salto" },
  { id: "2", name: "Ana", age: 29, city: "Rocha" },
  { id: "3", name: "Beto", age: 35, city: "Minas" }
];
const columns: KapiTableColumn<Row>[] = [
  { key: "name", label: "Nombre", sortable: true },
  { key: "age", label: "Edad", sortable: true },
  { key: "city", label: "Ciudad" }
];

const bodyNames = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((tr) => within(tr).getAllByRole("cell")[0]?.textContent);

describe.each([
  ["KapiTable", KapiTable],
  ["KapiDataTable", KapiDataTable]
] as const)("%s · «Ordenar por» del modo tarjeta", (_name, Table) => {
  it("con `mobileCards` dibuja UN select con las columnas ordenables, no una píldora por columna", async () => {
    const { container } = renderKapi(<Table columns={columns} rows={rows} keyField="id" mobileCards />);
    const select = screen.getByRole("combobox", { name: "Ordenar por" });
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent)
    ).toEqual(["Sin orden", "Nombre", "Edad"]);
    expect(select).toHaveValue("");
    // Sin orden no hay dirección que invertir: el botón no se dibuja.
    expect(screen.queryByRole("button", { name: "Orden ascendente" })).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin orden es un control compacto que dice «Ordenar» con un ícono, y se sigue llamando «Ordenar por»", () => {
    const { container } = renderKapi(<Table columns={columns} rows={rows} keyField="id" mobileCards />);
    const root = container.querySelector(".kapi-cardsort");
    expect(root).toHaveClass("is-idle");
    const label = container.querySelector(".kapi-cardsort__label");
    expect(label).toHaveTextContent(/^Ordenar$/);
    expect(label?.querySelector("svg")).not.toBeNull();
    const select = screen.getByRole("combobox", { name: "Ordenar por" });
    expect(select).toHaveAttribute("aria-label", "Ordenar por");
  });

  it("con orden muestra la columna elegida y el botón de dirección, sin la forma compacta", () => {
    const { container } = renderKapi(
      <Table
        columns={columns}
        rows={rows}
        keyField="id"
        mobileCards
        sort={{ key: "age", direction: "asc" }}
      />
    );
    expect(container.querySelector(".kapi-cardsort")).not.toHaveClass("is-idle");
    expect(container.querySelector(".kapi-cardsort__label")).toHaveTextContent(/^Ordenar por$/);
    expect(screen.getByRole("combobox", { name: "Ordenar por" })).toHaveValue("age");
    expect(screen.getByRole("button", { name: "Orden ascendente" })).toBeEnabled();
  });

  it("elegir una columna ordena ascendente y el botón invierte la dirección", async () => {
    const onSortChange = vi.fn();
    const { user } = renderKapi(
      <Table columns={columns} rows={rows} keyField="id" mobileCards onSortChange={onSortChange} />
    );
    await user.selectOptions(screen.getByRole("combobox", { name: "Ordenar por" }), "age");
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "age", direction: "asc" });
    expect(bodyNames()).toEqual(["Ana", "Beto", "Carla"]);
    await user.click(screen.getByRole("button", { name: "Orden ascendente" }));
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "age", direction: "desc" });
    expect(bodyNames()).toEqual(["Carla", "Beto", "Ana"]);
    expect(screen.getByRole("button", { name: "Orden descendente" })).toBeEnabled();
    await user.selectOptions(screen.getByRole("combobox", { name: "Ordenar por" }), "");
    expect(onSortChange).toHaveBeenLastCalledWith(null);
  });

  it("refleja el orden que llega por la cabecera o controlado", () => {
    renderKapi(
      <Table
        columns={columns}
        rows={rows}
        keyField="id"
        mobileCards
        sort={{ key: "name", direction: "desc" }}
      />
    );
    expect(screen.getByRole("combobox", { name: "Ordenar por" })).toHaveValue("name");
    expect(screen.getByRole("button", { name: "Orden descendente" })).toBeInTheDocument();
  });

  it("sin `mobileCards`, o sin columnas ordenables, no hay select (ordena la cabecera)", () => {
    const { unmount } = renderKapi(<Table columns={columns} rows={rows} keyField="id" />);
    expect(screen.queryByRole("combobox", { name: "Ordenar por" })).toBeNull();
    expect(screen.getByRole("button", { name: "Nombre" })).toBeInTheDocument();
    unmount();
    renderKapi(
      <Table
        columns={columns.map((c) => ({ ...c, sortable: false }))}
        rows={rows}
        keyField="id"
        mobileCards
      />
    );
    expect(screen.queryByRole("combobox", { name: "Ordenar por" })).toBeNull();
  });
});

describe("KapiTable.css · el modo tarjeta ordena con el select", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(join(here, "KapiTable.css"), "utf8");
  const cards = css.slice(css.indexOf("@container kapi-table (max-width: 599px)"));

  it("en tarjeta ya no se muestran las píldoras de las columnas ordenables", () => {
    const shown = /thead th\.kapi-cbcol,\s*\.kapi-table2 thead th\.is-sortable\s*\{\s*display: block/;
    expect(cards).not.toMatch(shown);
  });

  it("el select está oculto fuera de tarjeta y se muestra dentro de la container query", () => {
    const before = css.slice(0, css.indexOf("@container kapi-table (max-width: 599px)"));
    expect(before).toMatch(/\.kapi-cardsort\s*\{[^}]*display: none/);
    expect(cards).toMatch(/\.kapi-cardsort\s*\{[^}]*display: flex/);
  });

  it("sin orden no ocupa un renglón a lo ancho: va al final y el select nativo cubre el control", () => {
    expect(css).toMatch(/\.kapi-cardsort\.is-idle\s*\{[^}]*justify-content: flex-end/);
    expect(css).toMatch(
      /\.kapi-cardsort\.is-idle \.kapi-cardsort__select\s*\{[^}]*position: absolute;[^}]*opacity: 0/
    );
  });
});

describe("KapiTable · «Ordenar por» con selección", () => {
  it("con selección va en la celda de «seleccionar todo», no en un renglón aparte", async () => {
    const { container } = renderKapi(
      <KapiTable columns={columns} rows={rows} keyField="id" mobileCards selectable />
    );
    const select = screen.getByRole("combobox", { name: "Ordenar por" });
    const head = select.closest("th.kapi-cbcol");
    expect(head).not.toBeNull();
    expect(within(head as HTMLElement).getByRole("checkbox")).toBeInTheDocument();
    expect(container.querySelectorAll(".kapi-cardsort")).toHaveLength(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin selección sigue arriba de la tabla, fuera de la cabecera", () => {
    renderKapi(<KapiTable columns={columns} rows={rows} keyField="id" mobileCards />);
    expect(screen.getByRole("combobox", { name: "Ordenar por" }).closest("thead")).toBeNull();
  });
});

describe("KapiTable · tarjeta en una columna flex", () => {
  it("una tabla `card` sin `fill` no se encoge (su mínimo automático es 0 por el overflow)", () => {
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiTable.css"), "utf8");
    expect(css).toMatch(/\.kapi-table-shell--card:not\(\.kapi-table-shell--fill\)\s*\{\s*flex-shrink: 0;/);
  });
});

describe("KapiTable · acciones propias en la tarjeta", () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiTable.css"), "utf8");
  const cards = css.slice(css.indexOf("@container kapi-table (max-width: 599px)"));

  it("una celda de sólo botones va a la cabecera de la tarjeta; una columna `shrink` de datos no", () => {
    expect(cards).toMatch(/td:has\(> :is\(\.kapi-btn:not\(\.kapi-btn--link\), \.kapi-menubtn\)\)/);
    expect(cards).not.toMatch(/td\.is-shrink/);
  });

  it("un <button> suelto (un número con estilo de enlace) sigue siendo un dato con su rótulo", () => {
    expect(cards).not.toMatch(/:is\(button,/);
  });

  it("y sin rótulo: el «columna:» de la tarjeta no se dibuja para ellas", () => {
    expect(cards).toMatch(/\)\[data-label\]::before \{\s*content: none;/);
  });

  it("el rótulo de «Ordenar por» dentro de la celda de selección no se estira (`.kapi-cbcol label`)", () => {
    expect(cards).toMatch(/th\.kapi-cbcol > \.kapi-cardsort > \.kapi-cardsort__label \{\s*width: auto;/);
  });
});

describe("KapiTable.css · campos de la tarjeta", () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiTable.css"), "utf8");
  const cards = css.slice(css.indexOf("@container kapi-table (max-width: 599px)"));

  it("el rótulo puede encogerse: un rótulo largo no le quita el lugar al valor", () => {
    expect(cards).toMatch(/td\[data-label\]::before \{[^}]*flex: 0 1 auto;/);
  });

  it("en una tarjeta angosta el rótulo va arriba, en su renglón, y el valor toma todo el ancho", () => {
    const narrow = css.slice(css.indexOf("@container kapi-table (max-width: 399px)"));
    expect(narrow.length).toBeLessThan(css.length);
    expect(narrow).toMatch(/td\[data-label\] \{[^}]*flex-wrap: wrap;[^}]*text-align: start !important;/);
    expect(narrow).toMatch(/td\[data-label\]::before \{[^}]*flex: 1 1 100%;[^}]*max-width: none;/);
  });
});
