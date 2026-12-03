import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { axe } from "../../test/axe";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { KapiContextPanel, KapiContextSections } from "../navigation/KapiContextPanel";
import { KapiPanelGroup } from "../navigation/KapiPanelGroup";
import { KapiContextSlot } from "./KapiContextSlot";
import { KapiPanelItem, KapiPanelList } from "./KapiPanelParts";

const slot = () => document.querySelector(".kapi-ctxslot")!;
const tipOf = (button: HTMLElement) => document.getElementById(button.getAttribute("aria-describedby") ?? "");

const Panel = (props: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  collapsedMode?: "hidden" | "mini";
  onItem?: () => void;
}) => (
  <KapiContextSlot
    title="Trámites"
    open={props.open ?? false}
    {...(props.onOpenChange ? { onOpenChange: props.onOpenChange } : {})}
    collapsedMode={props.collapsedMode ?? "mini"}
  >
    <KapiPanelList>
      <KapiPanelItem
        icon={<svg data-testid="ico" />}
        badge={22}
        badgeLabel="22 esperando tu acción"
        trailing={<span>›</span>}
        onClick={props.onItem}
      >
        Mi trabajo
      </KapiPanelItem>
      <KapiPanelItem>Urgentes</KapiPanelItem>
    </KapiPanelList>
    <KapiContextSections
      sections={[
        {
          id: "r",
          label: "Recientes",
          items: [{ id: "c1", label: "CERT-0001", detail: "Certificado", initials: "LA" }]
        }
      ]}
    />
    <KapiPanelGroup
      label="Carpetas"
      icon={<svg />}
      badge="dot"
      badgeLabel="Hay novedades"
      items={[{ id: "u", label: "Urgentes" }]}
    />
  </KapiContextSlot>
);

afterEach(() => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false })));

describe('KapiContextSlot collapsedMode="mini" (DOM)', () => {
  it("plegado: tira de íconos; el nombre accesible conserva título y aviso, y el tooltip los muestra", async () => {
    const { container } = renderKapi(<Panel />);
    expect(slot()).toHaveClass("is-collapsed", "is-mini");
    const item = screen.getByRole("button", { name: "Mi trabajo 22 esperando tu acción" });
    expect(item).toHaveClass("kapi-ctxitem--mini");
    expect(item.querySelector(".kapi-navbadge--corner")).toHaveTextContent("22");
    expect(item).not.toHaveTextContent("›");
    expect(tipOf(item)).toHaveTextContent("Mi trabajo · 22 esperando tu acción");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin ícono muestra la inicial; un reciente, sus iniciales", () => {
    renderKapi(<Panel />);
    expect(
      screen.getByRole("button", { name: "Urgentes" }).querySelector(".kapi-ctxitem__initial")
    ).toHaveTextContent("U");
    expect(
      screen.getByRole("button", { name: "CERT-0001" }).querySelector(".kapi-ctxitem__initial")
    ).toHaveTextContent("LA");
  });

  it("clic en un ítem navega sin desplegar; la cabecera de un grupo despliega el panel y abre el grupo", async () => {
    const onItem = vi.fn();
    const onOpenChange = vi.fn();
    const { user } = renderKapi(<Panel onItem={onItem} onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: /Mi trabajo/ }));
    expect(onItem).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Carpetas Hay novedades" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
  });

  it("abierto, en modo hidden o en móvil, los ítems se dibujan normales", () => {
    const { rerender } = renderKapi(<Panel open />);
    expect(slot()).not.toHaveClass("is-mini");
    expect(screen.getByRole("button", { name: /Mi trabajo/ })).not.toHaveClass("kapi-ctxitem--mini");
    rerender(<Panel collapsedMode="hidden" />);
    expect(slot()).not.toHaveClass("is-mini");
    act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true }));
    rerender(<Panel />);
    expect(slot()).not.toHaveClass("is-mini");
  });

  it("KapiContextPanel plegado en mini: botón de desplegar arriba y los ítems como íconos; tocar uno selecciona", async () => {
    const onSelect = vi.fn();
    const onCollapsedChange = vi.fn();
    const { user, rerender } = renderKapi(
      <KapiContextPanel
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
    const aside = document.querySelector(".kapi-ctxpanel")!;
    expect(aside).toHaveClass("is-collapsed", "is-mini");
    expect(aside.firstElementChild).toHaveAccessibleName("Desplegar panel");
    await user.click(screen.getByRole("button", { name: "Alumnos 4 nuevos" }));
    expect(onSelect).toHaveBeenCalledWith("a");
    expect(onCollapsedChange).not.toHaveBeenCalled();
    rerender(
      <KapiContextPanel
        title="Personas"
        collapsed
        collapsedMode="hidden"
        onCollapsedChange={onCollapsedChange}
        sections={[{ id: "s", items: [{ id: "a", label: "Alumnos" }] }]}
      />
    );
    expect(screen.queryByRole("button", { name: "Alumnos" })).toBeNull();
  });

  it("sin collapsedMode, plegado queda en mini: el panel nunca se ve vacío", () => {
    renderKapi(
      <KapiContextPanel
        title="Personas"
        collapsed
        sections={[{ id: "s", items: [{ id: "a", label: "Alumnos" }] }]}
      />
    );
    expect(screen.getByRole("complementary")).toHaveClass("is-collapsed", "is-mini");
    expect(screen.getByRole("button", { name: "Alumnos" })).toBeInTheDocument();
  });

  it("KapiContextSlot sin collapsedMode también pliega en mini", () => {
    renderKapi(
      <KapiContextSlot title="Sistemas" open={false}>
        <KapiContextSections sections={[{ id: "s", items: [{ id: "a", label: "Alumnos" }] }]} />
      </KapiContextSlot>
    );
    expect(screen.getByRole("button", { name: "Alumnos" })).toHaveClass("kapi-ctxitem--mini");
  });

  it("un ítem enlace en mini es un <a> que navega solo (no llama a onSelect, igual que desplegado)", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(
      <KapiContextSlot title="Sistemas" open={false} collapsedMode="mini">
        <KapiContextSections
          onSelect={onSelect}
          sections={[{ id: "s", items: [{ id: "p", label: "Portal", href: "#portal", newTab: true }] }]}
        />
      </KapiContextSlot>
    );
    const link = screen.getByRole("link", { name: "Portal (se abre en una pestaña nueva)" });
    expect(link).toHaveAttribute("href", "#portal");
    expect(link).toHaveClass("kapi-ctxitem--mini");
    await user.click(link);
    expect(onSelect).not.toHaveBeenCalled();
  });
});
