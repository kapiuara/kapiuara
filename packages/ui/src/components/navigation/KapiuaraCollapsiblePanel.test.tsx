import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraCollapsiblePanel, KapiuaraCollapsiblePanelStripItem } from "./KapiuaraCollapsiblePanel";

const Panel = (props: Partial<Parameters<typeof KapiuaraCollapsiblePanel>[0]>) => (
  <KapiuaraCollapsiblePanel
    header={<b>Detalle</b>}
    strip={<KapiuaraCollapsiblePanelStripItem icon={<span />} label="Notas" active />}
    {...props}
  >
    <p>Contenido del panel</p>
  </KapiuaraCollapsiblePanel>
);

describe("KapiuaraCollapsiblePanel (DOM)", () => {
  it("es un aside nombrado; expandido muestra el cuerpo y el botón de plegar", () => {
    renderKapiuara(<Panel />);
    const aside = screen.getByRole("complementary", { name: "Panel lateral" });
    expect(aside).toHaveTextContent("Contenido del panel");
    expect(screen.getByRole("button", { name: "Plegar panel" })).toBeInTheDocument();
  });

  it("plegar muestra la tira y el foco pasa al botón de desplegar (no se pierde)", async () => {
    const onCollapsedChange = vi.fn();
    const { user } = renderKapiuara(<Panel onCollapsedChange={onCollapsedChange} />);
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByText("Contenido del panel")).not.toBeInTheDocument();
    const expand = screen.getByRole("button", { name: "Desplegar panel" });
    expect(expand).toHaveFocus();
    expect(screen.getByRole("button", { name: "Notas" })).toHaveAttribute("aria-pressed", "true");
    await user.keyboard("{Enter}");
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("button", { name: "Plegar panel" })).toHaveFocus();
  });

  it("controlado: sin cambiar collapsed no se pliega", async () => {
    const onCollapsedChange = vi.fn();
    const { user } = renderKapiuara(<Panel collapsed={false} onCollapsedChange={onCollapsedChange} />);
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    expect(screen.getByText("Contenido del panel")).toBeInTheDocument();
  });

  it("si el padre controlado rechaza el toggle, un cambio programático posterior no mueve el foco", async () => {
    const { user, rerender } = renderKapiuara(
      <>
        <Panel collapsed={false} onCollapsedChange={() => {}} />
        <input aria-label="Otro campo" />
      </>
    );
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    const other = screen.getByRole("textbox", { name: "Otro campo" });
    await user.click(other);
    rerender(
      <>
        <Panel collapsed onCollapsedChange={() => {}} />
        <input aria-label="Otro campo" />
      </>
    );
    expect(screen.getByRole("button", { name: "Desplegar panel" })).not.toHaveFocus();
    expect(other).toHaveFocus();
  });

  it("el ítem de la tira llama onClick y tiene tooltip con su label", async () => {
    const onClick = vi.fn();
    const { user } = renderKapiuara(
      <Panel
        defaultCollapsed
        strip={<KapiuaraCollapsiblePanelStripItem icon={<span />} label="Adjuntos" onClick={onClick} />}
      />
    );
    const item = screen.getByRole("button", { name: "Adjuntos" });
    expect(item).toHaveAttribute("aria-pressed", "false");
    expect(item).toHaveAccessibleDescription("Adjuntos");
    await user.click(item);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("no tiene violaciones de axe (expandido y plegado)", async () => {
    const { container, rerender } = renderKapiuara(<Panel />);
    expect(await axe(container)).toHaveNoViolations();
    rerender(<Panel collapsed />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("un onToggle sin migrar no compila (el nativo está omitido) y no llega al aside", () => {
    // @ts-expect-error `onToggle` ya no existe: el plegado se escucha con `onCollapsedChange`.
    renderKapiuara(<Panel onToggle={() => {}} />);
    expect(screen.getByRole("complementary")).not.toHaveAttribute("ontoggle");
  });
});
