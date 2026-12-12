import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KapiTable } from "./KapiTable";
import { csvHeaderOf } from "./tableLogic";

type Row = { id: number; state: string; name: string };
const rows: Row[] = [{ id: 1, state: "OK", name: "Ana" }];

/*
 * A rich header (an abbreviation with a tooltip, an icon) has no text the table can reuse. The
 * phone card used to leave that row unlabelled and the CSV used the raw key. `textLabel` is the
 * plain name the table falls back to wherever it needs text.
 */
describe("KapiTable column textLabel", () => {
  it("a rich header labels its phone card row with `textLabel`", () => {
    render(
      <KapiTable
        keyField="id"
        columns={[
          { key: "name" as const, label: "Nombre" },
          {
            key: "state" as const,
            label: <abbr title="Circuito de firmas">Circ.</abbr>,
            textLabel: "Circuito"
          }
        ]}
        rows={rows}
      />
    );
    expect(screen.getByRole("cell", { name: "OK" })).toHaveAttribute("data-label", "Circuito");
  });

  it("a text header keeps labelling its card row by itself", () => {
    render(<KapiTable keyField="id" columns={[{ key: "name" as const, label: "Nombre" }]} rows={rows} />);
    expect(screen.getByRole("cell", { name: "Ana" })).toHaveAttribute("data-label", "Nombre");
  });

  it("the CSV header prefers `textLabel` over the key", () => {
    expect(csvHeaderOf({ key: "state", label: <abbr>Circ.</abbr>, textLabel: "Circuito" })).toBe("Circuito");
    expect(csvHeaderOf({ key: "state", label: <abbr>Circ.</abbr> })).toBe("state");
    expect(csvHeaderOf({ key: "name", label: "Nombre", textLabel: "Otro" })).toBe("Nombre");
  });
});
