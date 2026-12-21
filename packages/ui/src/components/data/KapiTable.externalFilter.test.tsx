import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiInput } from "../inputs/KapiInput";
import { KapiFilterBar } from "../inputs/KapiFilterBar";
import { KapiTable } from "./KapiTable";

type Row = { id: number; cuenta: string };
const rows: Row[] = [
  { id: 1, cuenta: "Caja" },
  { id: 2, cuenta: "Banco Nación" },
  { id: 3, cuenta: "Proveedores" }
];

function Screen() {
  const [text, setText] = useState("");
  return (
    <>
      <KapiFilterBar
        search={
          <KapiInput aria-label="Buscar cuenta" value={text} onChange={(e) => setText(e.target.value)} />
        }
      />
      <KapiTable
        columns={[{ key: "cuenta", label: "Cuenta" }]}
        rows={rows}
        filter={{ text, column: null }}
        toolbar={<button type="button">Exportar</button>}
      />
    </>
  );
}

describe("KapiTable con el buscador en un KapiFilterBar vecino", () => {
  it("el `filter` controlado filtra las filas sin `filterable`, y las herramientas van a la fila de la barra", async () => {
    const { container, user } = renderKapi(<Screen />);
    await user.type(screen.getByRole("textbox", { name: "Buscar cuenta" }), "banco");
    expect(screen.getByRole("cell", { name: "Banco Nación" })).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "Caja" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exportar" }).closest(".kapi-filterbar__tools")).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });
});
