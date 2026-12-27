import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";

type Row = { id: string; name: string };
const columns = [{ key: "name" as const, label: "Nombre" }];
const rows: Row[] = [
  { id: "1", name: "Ana" },
  { id: "2", name: "Luis" }
];

describe("KapiTable fill: minimum height", () => {
  it("`minHeight` travels as the floor variable of the filling table (a number is px)", () => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} fill minHeight={320} />);
    const shell = container.querySelector<HTMLElement>(".kapi-table-shell");
    expect(shell).toHaveClass("kapi-table-shell--fill");
    expect(shell?.style.getPropertyValue("--kapi-table-fill-min")).toBe("320px");
  });

  it("a CSS length goes as written, and the consumer's style is kept", () => {
    const { container } = renderKapi(
      <KapiTable columns={columns} rows={rows} fill minHeight="40dvh" style={{ marginTop: "4px" }} />
    );
    const shell = container.querySelector<HTMLElement>(".kapi-table-shell");
    expect(shell?.style.getPropertyValue("--kapi-table-fill-min")).toBe("40dvh");
    expect(shell?.style.marginTop).toBe("4px");
  });

  it("without `minHeight` nothing is written inline: the default floor is the sheet's", () => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} fill />);
    const shell = container.querySelector<HTMLElement>(".kapi-table-shell");
    expect(shell?.getAttribute("style")).toBeNull();
  });

  it("without `fill` the floor is not written, and only an own `maxHeight` goes inline", () => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} minHeight={320} />);
    const shell = container.querySelector<HTMLElement>(".kapi-table-shell");
    expect(shell?.style.getPropertyValue("--kapi-table-fill-min")).toBe("");
    // The default cap lives in the sheet, so the cards can drop it (`visual/phoneDefaults.spec.ts`).
    expect(container.querySelector<HTMLElement>(".kapi-tablewrap")?.style.maxHeight).toBe("");
    const own = renderKapi(<KapiTable columns={columns} rows={rows} maxHeight="30vh" />);
    expect(own.container.querySelector<HTMLElement>(".kapi-tablewrap")?.style.maxHeight).toBe("30vh");
  });
});

describe("KapiTable accessible name", () => {
  it("`aria-label` lands on the <table>, not on the shell", () => {
    const { container, getByRole } = renderKapi(
      <KapiTable columns={columns} rows={rows} aria-label="Inscriptos" />
    );
    expect(getByRole("table", { name: "Inscriptos" })).toBe(container.querySelector("table"));
    expect(container.querySelector(".kapi-table-shell")).not.toHaveAttribute("aria-label");
  });

  it("`aria-labelledby` lands on the <table>", () => {
    const { container, getByRole } = renderKapi(
      <>
        <h2 id="titulo">Mesas de examen</h2>
        <KapiTable columns={columns} rows={rows} aria-labelledby="titulo" />
      </>
    );
    expect(getByRole("table", { name: "Mesas de examen" })).toBe(container.querySelector("table"));
  });

  it("`caption` draws a visually hidden <caption> as the first child of the table", () => {
    const { container, getByRole } = renderKapi(
      <KapiTable columns={columns} rows={rows} caption="Inscriptos por mesa" />
    );
    const caption = container.querySelector("table > caption");
    expect(caption).toBe(container.querySelector("table")?.firstElementChild);
    expect(caption).toHaveClass("kapi-sr-only");
    expect(getByRole("table", { name: "Inscriptos por mesa" })).toBeInTheDocument();
  });

  it("without them the table has no caption and no name attributes", () => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} />);
    const table = container.querySelector("table");
    expect(table?.querySelector("caption")).toBeNull();
    expect(table).not.toHaveAttribute("aria-label");
    expect(table).not.toHaveAttribute("aria-labelledby");
  });
});
