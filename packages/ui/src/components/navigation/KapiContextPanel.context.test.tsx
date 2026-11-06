import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiContextPanel, type KapiContextPanelSection } from "./KapiContextPanel";
import { useKapiPanelMini, type KapiPanelMiniState } from "./panelMini";

const sections: KapiContextPanelSection[] = [
  { id: "nav", label: "Secciones", items: [{ id: "legajo", label: "Legajo" }] }
];

describe("KapiContextPanel: contexto del modo mini", () => {
  it("el valor del contexto es el mismo objeto cuando el padre se vuelve a dibujar", () => {
    const seen: KapiPanelMiniState[] = [];
    const Probe = () => {
      seen.push(useKapiPanelMini());
      return null;
    };
    const panel = (onCollapsedChange: (collapsed: boolean) => void) => (
      <KapiContextPanel
        title="Alumno"
        sections={sections}
        collapsed
        collapsedMode="mini"
        onCollapsedChange={onCollapsedChange}
        hint={<Probe />}
      />
    );
    // Handler inline nuevo en cada render, como en una app: el valor no tiene que cambiar por eso.
    const { rerender } = renderKapi(panel(() => {}));
    rerender(panel(() => {}));
    rerender(panel(() => {}));
    expect(seen.length).toBeGreaterThanOrEqual(1);
    expect(seen[0]).toMatchObject({ mini: true, tooltipSide: "end" });
    expect(new Set(seen).size).toBe(1);
  });

  it("`expand` del contexto sigue desplegando con el último `onCollapsedChange`", () => {
    let state: KapiPanelMiniState | null = null;
    const Probe = () => {
      state = useKapiPanelMini();
      return null;
    };
    const first = vi.fn();
    const last = vi.fn();
    const panel = (onCollapsedChange: (collapsed: boolean) => void) => (
      <KapiContextPanel
        title="Alumno"
        sections={sections}
        collapsed
        collapsedMode="mini"
        onCollapsedChange={onCollapsedChange}
        hint={<Probe />}
      />
    );
    const { rerender } = renderKapi(panel(first));
    rerender(panel(last));
    (state as KapiPanelMiniState | null)?.expand();
    expect(first).not.toHaveBeenCalled();
    expect(last).toHaveBeenCalledWith(false);
  });

  it("el lado del tooltip sigue al `side` del panel", () => {
    let state: KapiPanelMiniState | null = null;
    const Probe = () => {
      state = useKapiPanelMini();
      return null;
    };
    renderKapi(
      <KapiContextPanel
        title="Alumno"
        sections={sections}
        side="right"
        collapsed
        collapsedMode="mini"
        hint={<Probe />}
      />
    );
    expect(screen.getByRole("complementary")).toHaveClass("is-mini");
    expect((state as KapiPanelMiniState | null)?.tooltipSide).toBe("start");
  });
});
