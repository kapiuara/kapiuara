import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiMatrix, type KapiMatrixMultiValue, type KapiMatrixSingleValue } from "./KapiMatrix";

const ROWS = [
  { id: "price", label: "El precio" },
  { id: "quality", label: "La calidad" }
] as const;
const COLUMNS = [
  { id: "bad", label: "Malo" },
  { id: "fair", label: "Regular" },
  { id: "good", label: "Bueno" }
] as const;

type RowId = (typeof ROWS)[number]["id"];
type ColId = (typeof COLUMNS)[number]["id"];

const radio = (name: string) => screen.getByRole("radio", { name }) as HTMLInputElement;
const checkbox = (name: string) => screen.getByRole("checkbox", { name }) as HTMLInputElement;

describe("KapiMatrix · table semantics", () => {
  it("is a named group holding a table with column and row headers", async () => {
    const { container } = renderKapi(<KapiMatrix label="Tu opinión" rows={ROWS} columns={COLUMNS} />);
    const group = screen.getByRole("group", { name: "Tu opinión" });
    const table = within(group).getByRole("table");
    expect(table.tagName).toBe("TABLE");
    const columnHeaders = within(table).getAllByRole("columnheader");
    expect(columnHeaders.map((th) => th.textContent)).toEqual(["Malo", "Regular", "Bueno"]);
    expect(columnHeaders.every((th) => th.tagName === "TH" && th.getAttribute("scope") === "col")).toBe(true);
    const rowHeaders = within(table).getAllByRole("rowheader");
    expect(rowHeaders.map((th) => th.textContent)).toEqual(["El precio", "La calidad"]);
    expect(rowHeaders.every((th) => th.tagName === "TH" && th.getAttribute("scope") === "row")).toBe(true);
    // header row + one row per statement, each with one cell per column
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(within(rows[1]!).getAllByRole("cell")).toHaveLength(3);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("names each cell control with its row and its column", () => {
    renderKapi(<KapiMatrix label="Tu opinión" rows={ROWS} columns={COLUMNS} />);
    expect(screen.getAllByRole("radio")).toHaveLength(6);
    expect(radio("El precio Malo")).toBeTruthy();
    expect(radio("La calidad Bueno")).toBeTruthy();
    // the option label stays in the DOM: the narrow layout shows it under the statement
    expect(radio("La calidad Bueno").closest("label")!.textContent).toBe("Bueno");
  });
});

describe("KapiMatrix · single", () => {
  it("chooses one answer per row by click", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiMatrix label="Tu opinión" rows={ROWS} columns={COLUMNS} onChange={onChange} />
    );
    await user.click(radio("El precio Regular"));
    expect(onChange).toHaveBeenLastCalledWith(
      { price: "fair" },
      { rowId: "price", columnId: "fair", checked: true }
    );
    await user.click(radio("La calidad Bueno"));
    expect(onChange).toHaveBeenLastCalledWith(
      { price: "fair", quality: "good" },
      { rowId: "quality", columnId: "good", checked: true }
    );
    await user.click(radio("El precio Malo"));
    expect(onChange).toHaveBeenLastCalledWith(
      { price: "bad", quality: "good" },
      { rowId: "price", columnId: "bad", checked: true }
    );
    expect(radio("El precio Malo").checked).toBe(true);
    expect(radio("El precio Regular").checked).toBe(false);
    expect(radio("La calidad Bueno").checked).toBe(true);
  });

  it("chooses with the keyboard: arrows inside a row, Tab to the next row", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiMatrix label="Tu opinión" rows={ROWS} columns={COLUMNS} onChange={onChange} />
    );
    await user.tab();
    expect(document.activeElement).toBe(radio("El precio Malo"));
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith({ price: "bad" }, expect.anything());
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith({ price: "fair" }, expect.anything());
    expect(document.activeElement).toBe(radio("El precio Regular"));
    await user.tab();
    expect(document.activeElement).toBe(radio("La calidad Malo"));
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith({ price: "fair", quality: "fair" }, expect.anything());
  });

  it("starts from defaultValue when uncontrolled", () => {
    renderKapi(
      <KapiMatrix label="Tu opinión" rows={ROWS} columns={COLUMNS} defaultValue={{ quality: "good" }} />
    );
    expect(radio("La calidad Bueno").checked).toBe(true);
    expect(screen.getAllByRole("radio").filter((el) => (el as HTMLInputElement).checked)).toHaveLength(1);
  });

  it("stays put when controlled and the parent ignores the change", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiMatrix
        label="Tu opinión"
        rows={ROWS}
        columns={COLUMNS}
        value={{ price: "bad" }}
        onChange={onChange}
      />
    );
    await user.click(radio("El precio Bueno"));
    expect(onChange).toHaveBeenCalledWith({ price: "good" }, expect.anything());
    expect(radio("El precio Malo").checked).toBe(true);
    expect(radio("El precio Bueno").checked).toBe(false);
  });

  it("follows a controlled value", async () => {
    const Harness = () => {
      const [value, setValue] = useState<KapiMatrixSingleValue<RowId, ColId>>({});
      return (
        <>
          <KapiMatrix label="Tu opinión" rows={ROWS} columns={COLUMNS} value={value} onChange={setValue} />
          <output>{JSON.stringify(value)}</output>
        </>
      );
    };
    const { user } = renderKapi(<Harness />);
    await user.click(radio("La calidad Regular"));
    expect(screen.getByRole("status").textContent).toBe('{"quality":"fair"}');
    expect(radio("La calidad Regular").checked).toBe(true);
  });
});

describe("KapiMatrix · multiple", () => {
  it("toggles several answers per row by click and by keyboard", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiMatrix multiple label="Tu opinión" rows={ROWS} columns={COLUMNS} onChange={onChange} />
    );
    expect(screen.getAllByRole("checkbox")).toHaveLength(6);
    await user.click(checkbox("El precio Malo"));
    expect(onChange).toHaveBeenLastCalledWith(
      { price: ["bad"] },
      { rowId: "price", columnId: "bad", checked: true }
    );
    await user.tab();
    expect(document.activeElement).toBe(checkbox("El precio Regular"));
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith({ price: ["bad", "fair"] }, expect.anything());
    await user.click(checkbox("El precio Malo"));
    expect(onChange).toHaveBeenLastCalledWith(
      { price: ["fair"] },
      { rowId: "price", columnId: "bad", checked: false }
    );
    await user.click(checkbox("El precio Regular"));
    expect(onChange).toHaveBeenLastCalledWith({}, expect.anything());
    expect(await axe(container)).toHaveNoViolations();
  });

  it("follows a controlled value and a defaultValue", async () => {
    const Harness = () => {
      const [value, setValue] = useState<KapiMatrixMultiValue<RowId, ColId>>({ price: ["good"] });
      return (
        <>
          <KapiMatrix
            multiple
            label="Tu opinión"
            rows={ROWS}
            columns={COLUMNS}
            value={value}
            onChange={setValue}
          />
          <output>{JSON.stringify(value)}</output>
        </>
      );
    };
    const { user, unmount } = renderKapi(<Harness />);
    expect(checkbox("El precio Bueno").checked).toBe(true);
    await user.click(checkbox("El precio Malo"));
    expect(screen.getByRole("status").textContent).toBe('{"price":["good","bad"]}');
    unmount();
    renderKapi(
      <KapiMatrix
        multiple
        label="Tu opinión"
        rows={ROWS}
        columns={COLUMNS}
        defaultValue={{ quality: ["bad", "fair"] }}
      />
    );
    expect(checkbox("La calidad Malo").checked).toBe(true);
    expect(checkbox("La calidad Regular").checked).toBe(true);
    expect(checkbox("La calidad Bueno").checked).toBe(false);
  });
});

describe("KapiMatrix · invalid rows", () => {
  it("marks the row group and its controls, with a mark that is not only color", async () => {
    const { container } = renderKapi(
      <KapiMatrix label="Tu opinión" rows={ROWS} columns={COLUMNS} invalidRows={["quality"]} />
    );
    const [, priceRow, qualityRow] = screen.getAllByRole("row");
    expect(qualityRow!.getAttribute("aria-invalid")).toBe("true");
    expect(priceRow!.getAttribute("aria-invalid")).toBeNull();
    const mark = within(qualityRow!).getByText("Revisa esta fila");
    expect(qualityRow!.querySelector("svg")).toBeTruthy();
    expect(priceRow!.querySelector("svg")).toBeNull();
    const bueno = radio("La calidad Bueno");
    expect(bueno.getAttribute("aria-invalid")).toBe("true");
    expect(bueno.getAttribute("aria-describedby")).toContain(mark.closest("[id]")!.id);
    expect(radio("El precio Bueno").getAttribute("aria-invalid")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("takes the mark text from labels", () => {
    renderKapi(
      <KapiMatrix
        label="Tu opinión"
        rows={ROWS}
        columns={COLUMNS}
        invalidRows={["price"]}
        labels={{ invalidRow: "Falta responder" }}
      />
    );
    expect(screen.getByText("Falta responder")).toBeTruthy();
  });
});

describe("KapiMatrix · field contract", () => {
  it("shows the error, marks every control invalid and requires an answer per row", async () => {
    const { container } = renderKapi(
      <KapiMatrix
        label="Tu opinión"
        required
        rows={ROWS}
        columns={COLUMNS}
        help="Una por fila"
        error="Responde todas las filas"
      />
    );
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Responde todas las filas");
    const group = screen.getByRole("group", { name: /Tu opinión/ });
    expect(group.getAttribute("aria-describedby")).toContain(alert.id);
    expect(group.getAttribute("aria-describedby")).toContain(screen.getByText("Una por fila").id);
    expect(group.querySelector("legend")!.textContent).toContain("*");
    const first = radio("El precio Malo");
    expect(first.getAttribute("aria-invalid")).toBe("true");
    expect(first.required).toBe(true);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("marks the controls with invalid alone", () => {
    renderKapi(<KapiMatrix label="Tu opinión" invalid rows={ROWS} columns={COLUMNS} />);
    expect(radio("La calidad Malo").getAttribute("aria-invalid")).toBe("true");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("submits each row as <name>[<rowId>]", () => {
    const { container } = renderKapi(
      <form>
        <KapiMatrix
          label="Tu opinión"
          name="opinion"
          rows={ROWS}
          columns={COLUMNS}
          defaultValue={{ price: "fair" }}
        />
        <KapiMatrix
          multiple
          label="Otra"
          name="multi"
          rows={ROWS}
          columns={COLUMNS}
          defaultValue={{ quality: ["bad", "good"] }}
        />
      </form>
    );
    const data = new FormData(container.querySelector("form")!);
    expect(data.get("opinion[price]")).toBe("fair");
    expect(data.has("opinion[quality]")).toBe(false);
    expect(data.getAll("multi[quality]")).toEqual(["bad", "good"]);
  });

  it("goes back to the initial value on a native form reset", async () => {
    const { user, container } = renderKapi(
      <form>
        <KapiMatrix label="Tu opinión" rows={ROWS} columns={COLUMNS} defaultValue={{ price: "fair" }} />
      </form>
    );
    await user.click(radio("El precio Bueno"));
    expect(radio("El precio Bueno").checked).toBe(true);
    container.querySelector("form")!.reset();
    await vi.waitFor(() => expect(radio("El precio Regular").checked).toBe(true));
  });

  it("disables a single row", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiMatrix
        label="Tu opinión"
        rows={[ROWS[0], { id: "support", label: "El soporte", disabled: true }]}
        columns={COLUMNS}
        onChange={onChange}
      />
    );
    expect(radio("El soporte Malo").disabled).toBe(true);
    expect(radio("El precio Malo").disabled).toBe(false);
    await user.click(radio("El soporte Malo"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("disables the whole matrix", () => {
    renderKapi(<KapiMatrix label="Tu opinión" disabled rows={ROWS} columns={COLUMNS} />);
    expect((screen.getByRole("group") as HTMLFieldSetElement).disabled).toBe(true);
    expect(screen.getAllByRole("radio").every((el) => (el as HTMLInputElement).disabled)).toBe(true);
  });

  it("calls onBlur only when focus leaves the whole matrix", async () => {
    const onBlur = vi.fn();
    const { user } = renderKapi(
      <>
        <KapiMatrix label="Tu opinión" rows={ROWS} columns={COLUMNS} onBlur={onBlur} />
        <button type="button">Seguir</button>
      </>
    );
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(radio("La calidad Malo"));
    expect(onBlur).not.toHaveBeenCalled();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Seguir" }));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("passes ref, className and classNames through", () => {
    const ref = { current: null as HTMLFieldSetElement | null };
    renderKapi(
      <KapiMatrix
        ref={ref}
        className="mine"
        classNames={{ row: "my-row" }}
        label="Tu opinión"
        rows={ROWS}
        columns={COLUMNS}
      />
    );
    expect(ref.current).toBe(screen.getByRole("group"));
    expect(ref.current!.className).toContain("kapi-matrix");
    expect(ref.current!.className).toContain("mine");
    expect(screen.getAllByRole("row")[1]!.className).toContain("my-row");
  });
});

describe("KapiMatrix · narrowLayout", () => {
  it("stacks the options of each row by default and marks nothing on the root", () => {
    renderKapi(<KapiMatrix label="Tu opinión" rows={ROWS} columns={COLUMNS} />);
    expect(screen.getByRole("group", { name: "Tu opinión" })).not.toHaveClass("kapi-matrix--narrow-inline");
  });

  it('marks the root with narrowLayout="inline" and keeps the same structure and names', async () => {
    const { container } = renderKapi(
      <KapiMatrix label="Tu opinión" rows={ROWS} columns={COLUMNS} narrowLayout="inline" />
    );
    expect(screen.getByRole("group", { name: "Tu opinión" })).toHaveClass("kapi-matrix--narrow-inline");
    expect(radio("El precio Bueno")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiMatrix · column description", () => {
  const ENDS = [
    { id: "1", label: "1", description: "Muy malo" },
    { id: "2", label: "2" },
    { id: "3", label: "3", description: "Muy bueno" }
  ] as const;

  it("draws it in the header of its column, under the label, and nowhere for a column without one", () => {
    renderKapi(<KapiMatrix label="Tu opinión" rows={ROWS} columns={ENDS} />);
    const headers = screen.getAllByRole("columnheader");
    expect(headers.map((th) => th.textContent)).toEqual(["1 Muy malo", "2", "3 Muy bueno"]);
    expect(headers[0]!.querySelector(".kapi-matrix__coldesc")!.textContent).toBe("Muy malo");
    expect(headers[1]!.querySelector(".kapi-matrix__coldesc")).toBeNull();
  });

  it("names each option with its row, its label and its description, once", async () => {
    const { container } = renderKapi(<KapiMatrix label="Tu opinión" rows={ROWS} columns={ENDS} />);
    expect(radio("El precio 1 Muy malo")).toBeTruthy();
    expect(radio("El precio 2")).toBeTruthy();
    expect(radio("La calidad 3 Muy bueno")).toBeTruthy();
    expect(await axe(container)).toHaveNoViolations();
  });
});
