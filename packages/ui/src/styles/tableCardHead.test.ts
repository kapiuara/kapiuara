import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * 2.24.0, the card header of KapiTable/KapiDataTable on a phone (`mobileCards`). Measured at 390px
 * in a real app: a table with three `shrink` data columns («ID», «Estado», «Ver») moved all three
 * into the card header, next to the first column, and squeezed it to a letter per line.
 * - Only action cells (library buttons and menus) go to the header; a `shrink` data cell stays a
 *   labelled field in the body.
 * - The header cell is the card title: no «COLUMN» label and start-aligned.
 * - A row with an action cell in the header and no expander makes its first data cell the title,
 *   so the action never sits alone in an empty top row.
 * jsdom does not apply CSS: the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/data/KapiTable.css"), "utf8")).filter((r) =>
  r.context.includes("@container kapi-table")
);
/** A library button that is an action: a `variant="link"` button reads as data (a turno, a name). */
const BTN = ".kapi-btn:not(.kapi-btn--link)";
const ACTION = `td:has(> :is(${BTN}, .kapi-menubtn)):not(:has(> :not(${BTN}, .kapi-menubtn)))`;
const squash = (s: string) => s.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");

it("a shrink data cell no longer goes to the card header nor loses its label", () => {
  const shrink = rules.filter((r) => /td\.is-shrink(?![\w-])/.test(r.selector));
  expect(shrink.map((r) => r.selector)).toEqual([]);
});

it("an action cell still goes to the header, unlabelled", () => {
  const head = rules.find((r) => squash(r.selector).endsWith(`tr ${ACTION}`));
  expect(head?.props.get("order")?.value).toBe("-1");
  expect(head?.props.get("flex")?.value).toBe("none");
  const label = rules.find((r) => squash(r.selector).endsWith(`${ACTION}[data-label]::before`));
  expect(label?.props.get("content")?.value).toBe("none");
});

it("several action cells: only the first pushes to the end", () => {
  const next = rules.find((r) => squash(r.selector).endsWith(`${ACTION} ~ ${ACTION}`));
  expect(next?.props.get("margin-inline-start")?.value).toBe("0");
});

/** First data cell of a row with a library button in a cell and no expander head (`:has()` does not nest). */
const IMPLICIT = `tr:has(> td > :is(${BTN}, .kapi-menubtn)):not(:has(> td.kapi-cardhead)) > td:nth-child(1 of [data-col]):not(${ACTION.slice(2)})`;

it("a row with a header action and no expander makes its first data cell the card title", () => {
  const head = rules.find(
    (r) => squash(r.selector).endsWith(IMPLICIT) && r.props.get("order")?.value === "-2"
  );
  expect(head?.props.get("flex")?.value).toBe("1 1 0");
});

it("the card title has no label and is start-aligned", () => {
  for (const head of ["tbody tr td.kapi-cardhead", IMPLICIT]) {
    const label = rules.find((r) => squash(r.selector).endsWith(`${head}[data-label]::before`));
    expect(label?.props.get("content")?.value, head).toBe("none");
    const align = rules.find((r) => {
      const text = r.props.get("text-align");
      return squash(r.selector).endsWith(head) && text?.value === "start" && text.important;
    });
    expect(align?.props.get("justify-content")?.value, head).toBe("flex-start");
  }
});

it("a cell holding only a link button is data: no card rule takes a bare .kapi-btn as an action", () => {
  // 2.29.0: a turno drawn as `KapiButton variant="link"` went up to the card header with `flex: none`
  // and `nowrap`, and left the title a letter per line at 390px.
  const bare = rules.filter((r) => /:is\(\.kapi-btn,|:not\(\.kapi-btn,/.test(squash(r.selector)));
  expect(bare.map((r) => r.selector)).toEqual([]);
});
