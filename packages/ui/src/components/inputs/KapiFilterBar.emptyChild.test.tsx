import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiFilterBar } from "./KapiFilterBar";

/*
 * 2.52.1: a child React does not paint counted as a filter. `{(a || b) && <Button />}` with empty
 * strings leaves `""`, and `Children.toArray` keeps it (it drops `null`, `undefined` and booleans
 * only), so the bar drew an empty item with the control's minimum height and an empty row.
 */
const EMPTY = "";

describe("KapiFilterBar · children React does not paint", () => {
  it("draws no item for an empty string, also inside a fragment", () => {
    const { container } = renderKapi(
      <KapiFilterBar>
        {EMPTY}
        {false}
        {null}
        <>
          {EMPTY}
          <button type="button">Sede</button>
        </>
      </KapiFilterBar>
    );
    expect(container.querySelectorAll(".kapi-filterbar__item")).toHaveLength(1);
  });

  it("draws no filter zone when every child is empty", () => {
    const { container } = renderKapi(
      <KapiFilterBar search={<input aria-label="Buscar" />}>{EMPTY}</KapiFilterBar>
    );
    expect(container.querySelectorAll(".kapi-filterbar__item")).toHaveLength(0);
    // Ni la zona: un grupo vacío seguiría ocupando su hueco en la fila.
    expect(container.querySelector(".kapi-filterbar__group")).toBeNull();
    expect(container.querySelector(".kapi-filterbar__toggle")).toBeNull();
  });

  it("keeps a real text child as a filter", () => {
    const { container } = renderKapi(<KapiFilterBar>Activos</KapiFilterBar>);
    expect(container.querySelectorAll(".kapi-filterbar__item")).toHaveLength(1);
  });
});
