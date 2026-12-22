import { describe, expectTypeOf, it } from "vitest";
import { KapiMatrix, type KapiMatrixChange } from "./KapiMatrix";

const ROWS = [
  { id: "r1", label: "Fila 1" },
  { id: "r2", label: "Fila 2" }
] as const;
const COLUMNS = [
  { id: "a", label: "A" },
  { id: "b", label: "B" }
] as const;

describe("KapiMatrix types", () => {
  it("emits one column id per row in single mode", () => {
    <KapiMatrix
      rows={ROWS}
      columns={COLUMNS}
      value={{ r1: "a" }}
      onChange={(value, change) => {
        expectTypeOf(value).toEqualTypeOf<Partial<Record<"r1" | "r2", "a" | "b">>>();
        expectTypeOf(change).toEqualTypeOf<KapiMatrixChange<"r1" | "r2", "a" | "b">>();
      }}
    />;
  });

  it("emits a list of column ids per row in multiple mode", () => {
    <KapiMatrix
      multiple
      rows={ROWS}
      columns={COLUMNS}
      defaultValue={{ r2: ["a", "b"] }}
      onChange={(value) => {
        expectTypeOf(value).toEqualTypeOf<Partial<Record<"r1" | "r2", ("a" | "b")[]>>>();
      }}
    />;
  });

  it("rejects a column id that does not exist", () => {
    // @ts-expect-error -- "z" is not a column id (NoInfer keeps ColId anchored to columns)
    <KapiMatrix rows={ROWS} columns={COLUMNS} value={{ r1: "z" }} />;
  });

  it("rejects a row id that does not exist", () => {
    // @ts-expect-error -- "r9" is not a row id (NoInfer keeps RowId anchored to rows)
    <KapiMatrix rows={ROWS} columns={COLUMNS} invalidRows={["r9"]} />;
  });

  it("rejects a list value in single mode and a single id in multiple mode", () => {
    // @ts-expect-error -- single mode takes one column id per row
    <KapiMatrix rows={ROWS} columns={COLUMNS} value={{ r1: ["a"] }} />;
    // @ts-expect-error -- multiple mode takes a list per row
    <KapiMatrix multiple rows={ROWS} columns={COLUMNS} value={{ r1: "a" }} />;
  });
});
