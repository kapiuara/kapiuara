import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderSuave } from "../test/renderSuave";
import { CapyTimeline } from "./display/CapyTimeline";
import { CapyAlert } from "./feedback/CapyAlert";
import { CapyFab } from "./feedback/CapyFab";
import { CapyProgress } from "./feedback/CapyProgress";
import { CapySegmented } from "./inputs/CapySegmented";
import { CapyRail } from "./layout/CapyRail";
import { CapyCollapsiblePanel } from "./navigation/CapyCollapsiblePanel";
import { CapyWizard } from "./navigation/CapyWizard";
import { CapyConfirm } from "./overlays/CapyConfirm";
import { CapyDropdown } from "./overlays/CapyDropdown";
import { CapyLoading } from "./overlays/CapyLoading";
import { CapyMenuButton } from "./overlays/CapyMenuButton";
import { CapyTooltip } from "./overlays/CapyTooltip";

// Política de passthrough: todo componente acepta className/style/id; los de raíz plana además
// data-*/aria-* y el resto de atributos nativos. Las props propias (rol, ARIA, clases base) no se pisan.
const native = { className: "extra", style: { marginTop: 3 }, id: "pt", "data-testid": "pt" } as const;

const expectRoot = (el: Element | null, baseClass: string) => {
  expect(el).not.toBeNull();
  expect(el).toHaveClass(baseClass, "extra");
  expect(el).toHaveAttribute("id", "pt");
  expect(el).toHaveStyle({ marginTop: "3px" });
};

describe("passthrough nativo: raíz plana (rest completo)", () => {
  it("display/feedback: Timeline, Alert, Progress", () => {
    renderSuave(
      <>
        <CapyTimeline {...native} id="tl" data-testid="tl" items={[{ text: "Alta" }]} />
        <CapyAlert {...native} id="al" data-testid="al" aria-live="off" title="Ojo" />
        <CapyProgress {...native} data-testid="pr" id="pr" value={40} ariaLabel="Avance" />
      </>
    );
    expect(screen.getByTestId("tl")).toHaveClass("capy-timeline", "extra");
    expect(screen.getByTestId("tl").tagName).toBe("OL");
    const alert = screen.getByTestId("al");
    expect(alert).toHaveClass("capy-alert", "extra");
    expect(alert).toHaveAttribute("role", "status");
    expect(alert).toHaveAttribute("aria-live", "off");
    expect(screen.getByTestId("pr")).toHaveAttribute("id", "pr");
    expect(screen.getByRole("progressbar", { name: "Avance" })).toBeInTheDocument();
  });

  it("CapySegmented: data-* y clase en el radiogroup sin perder el rol", () => {
    renderSuave(
      <CapySegmented
        {...native}
        aria-label="Vista"
        items={[
          { id: "a", label: "A" },
          { id: "b", label: "B" }
        ]}
        value="a"
        onChange={() => {}}
      />
    );
    const group = screen.getByRole("radiogroup", { name: "Vista" });
    expectRoot(group, "capy-seg");
    expect(group).toHaveAttribute("data-testid", "pt");
  });

  it("CapyRail, CapyCollapsiblePanel, CapyWizard y CapyDropdown", () => {
    const { unmount } = renderSuave(
      <CapyRail {...native} items={[{ id: "x", label: "Inicio", icon: null }]} />
    );
    expectRoot(screen.getByRole("navigation", { name: "Navegación principal" }), "capy-rail");
    unmount();

    const panel = renderSuave(<CapyCollapsiblePanel {...native}>Contenido</CapyCollapsiblePanel>);
    const aside = screen.getByRole("complementary", { name: "Panel lateral" });
    expectRoot(aside, "capy-cpanel");
    // El ancho propio (--cpanel-w) convive con el style del consumidor.
    expect(aside.style.getPropertyValue("--cpanel-w")).toBe("320px");
    panel.unmount();

    const wizard = renderSuave(<CapyWizard {...native} steps={[{ title: "Uno", content: "Paso" }]} />);
    expectRoot(screen.getByTestId("pt"), "capy-wz");
    wizard.unmount();

    renderSuave(<CapyDropdown {...native} value="Activo" options={["Activo", "Baja"]} onChange={() => {}} />);
    expectRoot(screen.getByTestId("pt"), "capy-dropdown");
  });
});

describe("passthrough nativo: compuestos y portaleados (className/style/id en la superficie)", () => {
  it("CapyConfirm: en la tarjeta del modal", () => {
    renderSuave(<CapyConfirm {...native} open title="¿Borrar?" onConfirm={() => {}} onCancel={() => {}} />);
    expectRoot(document.getElementById("pt"), "capy-modal");
  });

  it("CapyLoading: en la tarjeta del spinner", () => {
    renderSuave(<CapyLoading {...native} open />);
    expectRoot(document.getElementById("pt"), "capy-loading");
  });

  it("CapyTooltip y CapyMenuButton: en el envoltorio del disparador", () => {
    const { unmount } = renderSuave(
      <CapyTooltip {...native} label="Ayuda">
        <button type="button">?</button>
      </CapyTooltip>
    );
    expectRoot(document.getElementById("pt"), "capy-tip");
    unmount();

    renderSuave(<CapyMenuButton {...native} label="Acciones" items={[{ label: "Editar" }]} />);
    expectRoot(document.getElementById("pt"), "capy-menubtn");
  });

  it("CapyFab: en el contenedor flotante", () => {
    renderSuave(<CapyFab {...native} label="Nuevo" />);
    expectRoot(document.getElementById("pt"), "capy-fab-wrap");
  });
});
