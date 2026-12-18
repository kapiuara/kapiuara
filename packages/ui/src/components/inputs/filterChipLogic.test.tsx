import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { filterChipClasses } from "./filterChipLogic";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";
import { KapiSearchChip } from "./KapiSearchChip";
import { KapiSelect } from "./KapiSelect";

const chips = (size?: "sm" | 36) => (
  <>
    <KapiSelect variant="chip" size={size} chipLabel="Estado" options={[]} />
    <KapiDatePicker variant="chip" size={size} chipLabel="Fecha" />
    <KapiDateRangePicker variant="chip" size={size} chipLabel="Período" />
    <KapiSearchChip size={size} />
  </>
);

describe("chip de filtro: los cuatro controles respetan el mismo `size`", () => {
  it("un paso da el mismo modificador en todos", () => {
    const { container } = renderKapi(chips("sm"));
    expect(container.querySelectorAll(".kapi-filterchip")).toHaveLength(4);
    expect(container.querySelectorAll(".kapi-filterchip--sm")).toHaveLength(4);
  });

  it("sin size, la caja de siempre, sin modificador", () => {
    const { container } = renderKapi(chips());
    expect(container.querySelectorAll(".kapi-filterchip")).toHaveLength(4);
    expect(container.querySelector("[class*='kapi-filterchip--']")).toBeNull();
    expect(filterChipClasses("md")).toBe("kapi-filterchip");
  });

  it("un alto en px llega a la variable que lee la caja", () => {
    const { container } = renderKapi(chips(36));
    for (const chip of container.querySelectorAll<HTMLElement>(".kapi-filterchip"))
      expect(
        chip.closest<HTMLElement>("[style*='--kapi-ctl-h']")?.style.getPropertyValue("--kapi-ctl-h")
      ).toBe("36px");
  });

  it("como campo, el picker toma el paso del input", () => {
    const { container } = renderKapi(<KapiDatePicker size="lg" aria-label="Fecha" />);
    expect(container.querySelector(".kapi-dp__input")).toHaveClass("kapi-input--lg");
  });
});
