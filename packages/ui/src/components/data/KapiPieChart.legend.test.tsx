import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPieChart } from "./KapiPieChart";

const SLICES = [
  { id: "a", label: "Sueldos", value: 60 },
  { id: "b", label: "Alquiler", value: 40 }
];

describe("KapiPieChart sin leyenda", () => {
  it("con `legend={false}` no dibuja la leyenda, y la tabla sigue nombrando cada porción", async () => {
    const { container, user } = renderKapi(<KapiPieChart title="Gastos" slices={SLICES} legend={false} />);
    expect(screen.queryByText("Sueldos")).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    expect(screen.getByRole("rowheader", { name: "Sueldos" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("por defecto la leyenda sigue con el nombre de cada porción", () => {
    renderKapi(<KapiPieChart title="Gastos" slices={SLICES} />);
    expect(screen.getByText("Sueldos")).toBeInTheDocument();
  });
});
