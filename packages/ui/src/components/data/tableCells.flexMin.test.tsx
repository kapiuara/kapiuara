import { expect, it } from "vitest";
import { columnBoxStyle } from "./tableCells";
import type { KapiTableColumn } from "./tableTypes";

type Row = { name: string };
const box = (extra: Partial<KapiTableColumn<Row>>) =>
  columnBoxStyle<Row>({ key: "name", label: "Nombre", ...extra }, "th", {});

it("a flex column keeps its `minWidth`; without flex it is only for resizing", () => {
  expect(box({ flex: true, minWidth: 220 }).minWidth).toBe(220);
  expect(box({ flex: true }).minWidth).toBeUndefined();
  expect(box({ minWidth: 220 }).minWidth).toBeUndefined();
  expect(box({ width: 100, minWidth: 60 }).minWidth).toBe(100);
  expect(box({ flex: true, width: 100, minWidth: 220 }).minWidth).toBe(220);
  expect(box({ flex: true, width: 300, minWidth: 220 }).minWidth).toBe(300);
});

it("a resized width wins", () => {
  expect(
    columnBoxStyle<Row>({ key: "name", label: "N", flex: true, minWidth: 220 }, "th", { name: 300 })
  ).toEqual({
    width: 300,
    minWidth: 300,
    maxWidth: 300
  });
});
