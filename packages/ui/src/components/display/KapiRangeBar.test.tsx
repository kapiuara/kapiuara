import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiRangeAxis, KapiRangeBar, KapiRangeLegend } from "./KapiRangeBar";

const hora = (v: number) => `${Math.floor(v)}:${String(Math.round((v % 1) * 60)).padStart(2, "0")}`;

describe("KapiRangeBar", () => {
  it("is an image named by its labelled segments, with one shape per segment", async () => {
    const { container, getByRole } = renderKapi(
      <KapiRangeBar
        min={6}
        max={20}
        format={hora}
        segments={[
          { from: 8, to: 15, variant: "soft", label: "Horario" },
          { from: 8.5, to: 14, label: "Fichado", tone: "success" },
          { from: 16, variant: "open", tone: "danger", label: "Sin salida" }
        ]}
      />
    );
    const bar = getByRole("img");
    expect(bar).toHaveAccessibleName("Horario 8:00–15:00; Fichado 8:30–14:00; Sin salida 16:00–…");
    const segs = container.querySelectorAll<HTMLElement>(".kapi-rangebar__segment");
    expect([...segs].map((s) => s.dataset.variant)).toEqual(["soft", "solid", "open"]);
    expect(segs[1]!.dataset.tone).toBe("success");
    expect(parseFloat(segs[2]!.style.width)).toBeCloseTo((4 / 14) * 100, 3);
    await expect(axe(container)).resolves.toHaveNoViolations();
  });

  it("lets aria-label win and leaves out a segment off the track", () => {
    const { container, getByRole } = renderKapi(
      <KapiRangeBar
        aria-label="Lunes"
        min={6}
        max={20}
        segments={[
          { from: 1, to: 2 },
          { from: 7, to: 9 }
        ]}
      />
    );
    expect(getByRole("img")).toHaveAccessibleName("Lunes");
    expect(container.querySelectorAll(".kapi-rangebar__segment")).toHaveLength(1);
  });
});

describe("KapiRangeLegend and KapiRangeAxis", () => {
  it("lists each kind of segment and marks the ticks on the track, hidden from assistive technology", async () => {
    const { container, getAllByRole } = renderKapi(
      <>
        <KapiRangeLegend
          items={[
            { label: "Horario teórico", variant: "soft" },
            { label: "Sin salida", variant: "open", tone: "danger" }
          ]}
        />
        <KapiRangeAxis min={6} max={20} ticks={[4, 6, 13, 20]} format={(v) => `${v} h`} />
      </>
    );
    expect(getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Horario teórico", "Sin salida"]);
    const axis = container.querySelector(".kapi-rangeaxis")!;
    expect(axis).toHaveAttribute("aria-hidden", "true");
    const ticks = [...axis.querySelectorAll<HTMLElement>(".kapi-rangeaxis__tick")];
    expect(ticks.map((t) => [t.textContent, t.dataset.edge])).toEqual([
      ["6 h", "start"],
      ["13 h", undefined],
      ["20 h", "end"]
    ]);
    await expect(axe(container)).resolves.toHaveNoViolations();
  });
});
