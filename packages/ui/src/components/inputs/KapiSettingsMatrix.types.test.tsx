import { useState } from "react";
import { describe, expectTypeOf, it } from "vitest";
import {
  KapiSettingsMatrix,
  type KapiSettingsMatrixChange,
  type KapiSettingsMatrixValue
} from "./KapiSettingsMatrix";

const ROWS = [
  { id: "r1", label: "Fila 1", group: "g1" },
  { id: "r2", label: "Fila 2", group: "g1", unavailable: ["b"] }
] as const;
const COLUMNS = [
  { id: "a", label: "A" },
  { id: "b", label: "B" }
] as const;
const GROUPS = [{ id: "g1", label: "Grupo 1" }] as const;

describe("KapiSettingsMatrix types", () => {
  it("infers every id from rows and columns, and a boolean cell", () => {
    <KapiSettingsMatrix
      rows={ROWS}
      columns={COLUMNS}
      groups={GROUPS}
      defaultValue={{ r1: { a: true } }}
      onChange={(value, change) => {
        expectTypeOf(value).toEqualTypeOf<KapiSettingsMatrixValue<"r1" | "r2", "a" | "b", boolean>>();
        expectTypeOf(change).toEqualTypeOf<KapiSettingsMatrixChange<"r1" | "r2", "a" | "b">>();
      }}
      onEnabledRowsChange={(rows) => {
        expectTypeOf(rows).toEqualTypeOf<("r1" | "r2")[]>();
      }}
    />;
  });

  it("is boolean without a value too", () => {
    <KapiSettingsMatrix
      rows={ROWS}
      columns={COLUMNS}
      onChange={(value) => {
        expectTypeOf(value).toEqualTypeOf<KapiSettingsMatrixValue<"r1" | "r2", "a" | "b", boolean>>();
      }}
    />;
  });

  it("takes the cell type from the value, for a custom cell", () => {
    type Priority = "low" | "high";
    const Priorities = () => {
      const [value, setValue] = useState<KapiSettingsMatrixValue<"r1" | "r2", "a" | "b", Priority>>({});
      return (
        <KapiSettingsMatrix
          rows={ROWS}
          columns={COLUMNS}
          value={value}
          onChange={setValue}
          renderCell={(cell) => {
            expectTypeOf(cell.value).toEqualTypeOf<Priority | undefined>();
            expectTypeOf(cell.column.id).toEqualTypeOf<"a" | "b">();
            // @ts-expect-error -- "other" is not a value of the cell
            cell.onChange("other");
            return <span>{cell.value}</span>;
          }}
        />
      );
    };
    <Priorities />;
  });

  it("takes the cell type from a literal or a plain record too", () => {
    <KapiSettingsMatrix
      rows={ROWS}
      columns={COLUMNS}
      defaultValue={{ r1: { a: "low" } }}
      onChange={(value) => {
        expectTypeOf(value).toEqualTypeOf<KapiSettingsMatrixValue<"r1" | "r2", "a" | "b", string>>();
      }}
    />;
    const record: Record<string, Record<string, number>> = {};
    <KapiSettingsMatrix
      rows={[{ id: "x" as string, label: "X" }]}
      columns={[{ id: "y" as string, label: "Y" }]}
      value={record}
      renderCell={(cell) => {
        expectTypeOf(cell.value).toEqualTypeOf<number | undefined>();
        return null;
      }}
    />;
  });

  it("rejects ids that do not exist", () => {
    // @ts-expect-error -- "r9" is not a row id
    <KapiSettingsMatrix rows={ROWS} columns={COLUMNS} defaultValue={{ r9: { a: true } }} />;
    // @ts-expect-error -- "z" is not a column id
    <KapiSettingsMatrix rows={ROWS} columns={COLUMNS} value={{ r1: { z: true } }} />;
    // @ts-expect-error -- "r9" is not a row id
    <KapiSettingsMatrix rows={ROWS} columns={COLUMNS} enabledRows={["r9"]} />;
    // @ts-expect-error -- "z" is not a column id
    <KapiSettingsMatrix rows={ROWS} columns={COLUMNS} saving={[{ rowId: "r1", columnId: "z" }]} />;
    // @ts-expect-error -- "g1" is not in groups
    <KapiSettingsMatrix rows={ROWS} columns={COLUMNS} groups={[{ id: "g9", label: "Otro" }]} />;
    // @ts-expect-error -- "z" is not a column id
    <KapiSettingsMatrix rows={[{ id: "r1", label: "F", unavailable: ["z"] }]} columns={COLUMNS} />;
  });
});
