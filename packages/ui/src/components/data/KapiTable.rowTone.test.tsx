import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiDataTable } from "./KapiDataTable";
import { KapiTable } from "./KapiTable";

type Account = { id: string; name: string; level: number; kind: "normal" | "warn" | "total" };
const rows: Account[] = [
  { id: "1", name: "Activo", level: 0, kind: "normal" },
  { id: "2", name: "Caja", level: 1, kind: "warn" },
  { id: "3", name: "Fondo fijo", level: 2, kind: "normal" },
  { id: "4", name: "Total activo", level: 0, kind: "total" }
];
const tone = (r: Account) => (r.kind === "warn" ? "warning" : r.kind === "total" ? "total" : undefined);
const columns = [
  { key: "name" as const, label: "Cuenta", indent: (r: Account) => r.level },
  { key: "kind" as const, label: "Tipo" }
];
const rowOf = (name: string) => screen.getByRole("cell", { name }).closest("tr");

describe("Tono por fila y sangría por nivel", () => {
  it("KapiTable: `rowTone` marca cada fila con su tono y deja sin clase a las demás", async () => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} rowTone={tone} />);
    expect(rowOf("Caja")).toHaveClass("kapi-row--warning");
    expect(rowOf("Total activo")).toHaveClass("kapi-row--total");
    expect(rowOf("Activo")!.className).not.toMatch(/kapi-row--/);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("`neutral` marca una fila de grupo o subtítulo con su propia clase", () => {
    renderKapi(
      <KapiTable columns={columns} rows={rows} rowTone={(r) => (r.level === 0 ? "neutral" : undefined)} />
    );
    expect(rowOf("Activo")).toHaveClass("kapi-row--neutral");
    expect(rowOf("Caja")!.className).not.toMatch(/kapi-row--/);
  });

  it("KapiDataTable acepta el mismo `rowTone`", () => {
    renderKapi(<KapiDataTable columns={columns} rows={rows} rowTone={tone} />);
    expect(rowOf("Caja")).toHaveClass("kapi-row--warning");
    expect(rowOf("Total activo")).toHaveClass("kapi-row--total");
  });

  it("una columna con `indent` sangra la celda según el nivel de la fila", () => {
    renderKapi(<KapiTable columns={columns} rows={rows} />);
    const caja = screen.getByRole("cell", { name: "Caja" });
    expect(caja).toHaveClass("is-indented");
    expect(caja.style.getPropertyValue("--kapi-cell-indent")).toBe("1");
    expect(
      screen.getByRole("cell", { name: "Fondo fijo" }).style.getPropertyValue("--kapi-cell-indent")
    ).toBe("2");
    // Nivel 0: sin sangría ni clase.
    expect(screen.getByRole("cell", { name: "Activo" })).not.toHaveClass("is-indented");
  });

  it("KapiDataTable sangra igual, y un nivel inválido (negativo o no entero) se acota", () => {
    const odd = [
      { id: "a", name: "Menos", level: -2, kind: "normal" as const },
      { id: "b", name: "Medio", level: 1.7, kind: "normal" as const }
    ];
    renderKapi(<KapiDataTable columns={columns} rows={odd} />);
    expect(screen.getByRole("cell", { name: "Menos" })).not.toHaveClass("is-indented");
    expect(screen.getByRole("cell", { name: "Medio" }).style.getPropertyValue("--kapi-cell-indent")).toBe(
      "1"
    );
  });
});
