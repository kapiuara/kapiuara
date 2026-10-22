import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SHELL_MOBILE_QUERY } from "../../hooks/useMediaQuery";
import { axe } from "../../test/axe";
import { setMediaMatches } from "../../test/matchMedia";
import { renderSuave } from "../../test/renderSuave";
import { CapyContextPanel, CapyContextSections } from "../navigation/CapyContextPanel";
import { CapyPanelGroup } from "../navigation/CapyPanelGroup";
import { CapyContextSlot } from "./CapyContextSlot";
import { CapyPanelItem, CapyPanelList } from "./CapyPanelParts";

const slot = () => document.querySelector(".capy-ctxslot")!;
const tipOf = (button: HTMLElement) => document.getElementById(button.getAttribute("aria-describedby") ?? "");

const Panel = (props: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  collapsedMode?: "hidden" | "mini";
  onItem?: () => void;
}) => (
  <CapyContextSlot
    title="Trámites"
    open={props.open ?? false}
    {...(props.onOpenChange ? { onOpenChange: props.onOpenChange } : {})}
    collapsedMode={props.collapsedMode ?? "mini"}
  >
    <CapyPanelList>
      <CapyPanelItem
        icon={<svg data-testid="ico" />}
        badge={22}
        badgeLabel="22 esperando tu acción"
        trailing={<span>›</span>}
        onClick={props.onItem}
      >
        Mi trabajo
      </CapyPanelItem>
      <CapyPanelItem>Urgentes</CapyPanelItem>
    </CapyPanelList>
    <CapyContextSections
      sections={[
        {
          id: "r",
          label: "Recientes",
          items: [{ id: "c1", label: "CERT-0001", detail: "Certificado", initials: "LA" }]
        }
      ]}
    />
    <CapyPanelGroup
      label="Carpetas"
      icon={<svg />}
      badge="dot"
      badgeLabel="Hay novedades"
      items={[{ id: "u", label: "Urgentes" }]}
    />
  </CapyContextSlot>
);

afterEach(() => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false })));

describe('CapyContextSlot collapsedMode="mini" (DOM)', () => {
  it("plegado: tira de íconos; el nombre accesible conserva título y aviso, y el tooltip los muestra", async () => {
    const { container } = renderSuave(<Panel />);
    expect(slot()).toHaveClass("is-collapsed", "is-mini");
    const item = screen.getByRole("button", { name: "Mi trabajo 22 esperando tu acción" });
    expect(item).toHaveClass("capy-ctxitem--mini");
    expect(item.querySelector(".capy-navbadge--corner")).toHaveTextContent("22");
    expect(item).not.toHaveTextContent("›");
    expect(tipOf(item)).toHaveTextContent("Mi trabajo · 22 esperando tu acción");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin ícono muestra la inicial; un reciente, sus iniciales", () => {
    renderSuave(<Panel />);
    expect(
      screen.getByRole("button", { name: "Urgentes" }).querySelector(".capy-ctxitem__initial")
    ).toHaveTextContent("U");
    expect(
      screen.getByRole("button", { name: "CERT-0001" }).querySelector(".capy-ctxitem__initial")
    ).toHaveTextContent("LA");
  });

  it("clic en un ítem navega sin desplegar; la cabecera de un grupo despliega el panel y abre el grupo", async () => {
    const onItem = vi.fn();
    const onOpenChange = vi.fn();
    const { user } = renderSuave(<Panel onItem={onItem} onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: /Mi trabajo/ }));
    expect(onItem).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Carpetas Hay novedades" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
  });

  it("abierto, en modo hidden o en móvil, los ítems se dibujan normales", () => {
    const { rerender } = renderSuave(<Panel open />);
    expect(slot()).not.toHaveClass("is-mini");
    expect(screen.getByRole("button", { name: /Mi trabajo/ })).not.toHaveClass("capy-ctxitem--mini");
    rerender(<Panel collapsedMode="hidden" />);
    expect(slot()).not.toHaveClass("is-mini");
    act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true }));
    rerender(<Panel />);
    expect(slot()).not.toHaveClass("is-mini");
  });

  it("CapyContextPanel plegado en mini: botón de desplegar arriba y los ítems como íconos; tocar uno selecciona", async () => {
    const onSelect = vi.fn();
    const onCollapsedChange = vi.fn();
    const { user, rerender } = renderSuave(
      <CapyContextPanel
        title="Personas"
        collapsed
        onCollapsedChange={onCollapsedChange}
        collapsedMode="mini"
        onSelect={onSelect}
        sections={[
          { id: "s", items: [{ id: "a", label: "Alumnos", icon: <svg />, badge: 4, badgeLabel: "4 nuevos" }] }
        ]}
      />
    );
    const aside = document.querySelector(".capy-ctxpanel")!;
    expect(aside).toHaveClass("is-collapsed", "is-mini");
    expect(aside.firstElementChild).toHaveAccessibleName("Desplegar panel");
    await user.click(screen.getByRole("button", { name: "Alumnos 4 nuevos" }));
    expect(onSelect).toHaveBeenCalledWith("a");
    expect(onCollapsedChange).not.toHaveBeenCalled();
    rerender(
      <CapyContextPanel
        title="Personas"
        collapsed
        onCollapsedChange={onCollapsedChange}
        sections={[{ id: "s", items: [{ id: "a", label: "Alumnos" }] }]}
      />
    );
    expect(screen.queryByRole("button", { name: "Alumnos" })).toBeNull();
  });

  it("un ítem enlace en mini es un <a> que navega solo (no llama a onSelect, igual que desplegado)", async () => {
    const onSelect = vi.fn();
    const { user } = renderSuave(
      <CapyContextSlot title="Sistemas" open={false} collapsedMode="mini">
        <CapyContextSections
          onSelect={onSelect}
          sections={[{ id: "s", items: [{ id: "p", label: "Portal", href: "#portal", newTab: true }] }]}
        />
      </CapyContextSlot>
    );
    const link = screen.getByRole("link", { name: "Portal (se abre en una pestaña nueva)" });
    expect(link).toHaveAttribute("href", "#portal");
    expect(link).toHaveClass("capy-ctxitem--mini");
    await user.click(link);
    expect(onSelect).not.toHaveBeenCalled();
  });
});
