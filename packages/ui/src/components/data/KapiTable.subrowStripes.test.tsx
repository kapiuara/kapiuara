import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules, splitTopLevel } from "../../../scripts/cssOrder.mjs";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable, type KapiTableColumn } from "./KapiTable";

/*
 * 2.29.1: an expanded row's panel looked different by the parity of its parent row. Under an odd row
 * the panel is an EVEN child of the tbody, and the descendant zebra (`tbody tr:nth-child(even) td`)
 * reached every cell of a table nested in it through that outer row: the nested table lost its own
 * stripes and its card look. Under an even row it kept them. The open row also counted in the zebra,
 * so every row below it swapped colour.
 *
 * jsdom does not apply the cascade, but it does run `Element.matches`, so the zebra selector is read
 * from the stylesheet and asked about every cell of a real render: the rows that get the stripe are
 * the table's own even DATA rows, and the nested table's own even rows, nothing else.
 */
const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "KapiTable.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Every selector of KapiTable.css whose rule paints `background: var(--kapi-surface)` on row cells. */
const zebraSelectors = (): string[] =>
  [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)]
    .filter(
      ([, sel, body]) =>
        /nth-child\(even/.test(sel ?? "") && /background:\s*var\(--kapi-surface\)/.test(body ?? "")
    )
    .map(([, sel]) => (sel ?? "").trim().replace(/\s+/g, " "))
    // Card density and the phone card mode are other layouts with their own rules.
    .filter((sel) => !sel.includes("--card") && !sel.includes("--plain"));

type Row = { id: string; name: string };
const columns: KapiTableColumn<Row>[] = [{ key: "name", label: "Nombre" }];
const rows: Row[] = ["a", "b", "c", "d", "e"].map((id) => ({ id, name: `Fila ${id}` }));
const nested: Row[] = ["x", "y", "z"].map((id) => ({ id, name: `Plan ${id}` }));

const striped = (root: HTMLElement, selectors: string[]) =>
  [...root.querySelectorAll("td")]
    .filter((td) => selectors.some((s) => td.matches(s)))
    .map((td) => td.textContent?.trim());

describe("KapiTable: the open row's panel does not depend on its parent's parity", () => {
  it("the zebra rule reaches rows with `>` and leaves the open row out of the count", () => {
    const selectors = zebraSelectors();
    expect(selectors).toEqual([
      ".kapi .kapi-table2 > tbody > tr:nth-child(even of :where(:not(.kapi-subrow))) > :is(td, th)"
    ]);
  });

  it.each([
    ["an odd row (a)", ["a"]],
    ["an even row (b)", ["b"]],
    ["both", ["a", "b"]]
  ])("with %s open, only the own even data rows and the nested even rows are striped", (_, open) => {
    const { container } = renderKapi(
      <KapiTable
        keyField="id"
        columns={columns}
        rows={rows}
        defaultExpandedIds={open}
        renderSubComponent={() => <KapiTable keyField="id" columns={columns} rows={nested} />}
      />
    );
    expect(container.querySelectorAll("tr.kapi-subrow")).toHaveLength(open.length);
    const cells = striped(container, zebraSelectors()).filter(
      (t) => t?.startsWith("Fila") || t?.startsWith("Plan")
    );
    // b and d are the 2nd and 4th DATA rows whatever is open; y is the 2nd row of each nested table.
    expect(cells).toEqual([
      ...(open.includes("a") ? ["Plan y"] : []),
      "Fila b",
      ...(open.includes("b") ? ["Plan y"] : []),
      "Fila d"
    ]);
  });

  it("the open panel has its own surface, the same under any row, and a nested table is a card on it", () => {
    const rule = (selector: string) =>
      [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].find(
        ([, sel]) => (sel ?? "").trim().replace(/\s+/g, " ") === selector
      )?.[2];
    expect(rule(".kapi .kapi-table2 > tbody > tr.kapi-subrow > td")).toMatch(
      /background:\s*var\(--kapi-bg\)/
    );
    const card = rule(".kapi .kapi-subrow .kapi-table-shell:not(.kapi-table-shell--card)");
    expect(card).toMatch(/background:\s*var\(--kapi-card\)/);
    expect(card).toMatch(/border:\s*1px solid var\(--kapi-border\)/);
  });

  it("no sheet stripes or hovers with a descendant selector that reaches nested tables", () => {
    // Every sheet of `src/`, nesting resolved: the table rules left `styles/kapi.css` for this
    // co-located sheet, and reading only the base passed with the old rule back in `KapiTable.css`.
    const src = join(here, "../..");
    const sheets = (dir: string): string[] =>
      readdirSync(dir).flatMap((n) => {
        const p = join(dir, n);
        if (statSync(p).isDirectory()) return sheets(p);
        return n.endsWith(".css") ? [p] : [];
      });
    const paintsRows = sheets(src)
      .flatMap((p) =>
        parseRules(readFileSync(p, "utf8")).map((r) => ({ ...r, file: p.slice(src.length + 1) }))
      )
      .filter(
        (r) =>
          /\.kapi-table2(?![\w])/.test(r.selector) &&
          /tr:nth-child\(even|tr:hover/.test(r.selector) &&
          (r.props.has("background") || r.props.has("background-color")) &&
          // Card density and the phone card mode are other layouts with their own rules.
          !r.selector.includes("--card")
      );
    // The zebra and the hover, each also for `plain`: the rules this test is about do exist.
    expect(paintsRows.map((r) => r.file)).toEqual(Array(4).fill("components/data/KapiTable.css"));
    // From the table on, the path to the cell is `> tbody > tr… > cell`, with no descendant step.
    const childPath = (selector: string) => {
      const steps = splitTopLevel(selector, (ch) => ch === " ");
      const [, ...path] = steps.slice(steps.findIndex((step) => step.startsWith(".kapi-table2")));
      return (
        path.length === 6 &&
        [0, 2, 4].every((k) => path[k] === ">") &&
        path[1] === "tbody" &&
        /^tr[:.]/.test(path[3] ?? "")
      );
    };
    const descendant = paintsRows
      .filter((r) => !childPath(r.selector))
      .map((r) => `${r.file} · ${r.selector}`);
    expect(descendant).toEqual([]);
  });
});
