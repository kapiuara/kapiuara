import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SHELL_MOBILE_QUERY } from "../../hooks/useMediaQuery";
import { axe } from "../../test/axe";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraContextPanel, KapiuaraContextSections } from "../navigation/KapiuaraContextPanel";
import { KapiuaraPanelGroup } from "../navigation/KapiuaraPanelGroup";
import { KapiuaraContextSlot } from "./KapiuaraContextSlot";
import { KapiuaraPanelItem, KapiuaraPanelList } from "./KapiuaraPanelParts";

const slot = () => document.querySelector(".kapiuara-ctxslot")!;
const tipOf = (button: HTMLElement) => document.getElementById(button.getAttribute("aria-describedby") ?? "");

const Panel = (props: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  collapsedMode?: "hidden" | "mini";
  onItem?: () => void;
}) => (
  <KapiuaraContextSlot
    title="Trámites"
    open={props.open ?? false}
    {...(props.onOpenChange ? { onOpenChange: props.onOpenChange } : {})}
    collapsedMode={props.collapsedMode ?? "mini"}
  >
    <KapiuaraPanelList>
      <KapiuaraPanelItem
        icon={<svg data-testid="ico" />}
        badge={22}
        badgeLabel="22 esperando tu acción"
        trailing={<span>›</span>}
        onClick={props.onItem}
      >
        Mi trabajo
      </KapiuaraPanelItem>
      <KapiuaraPanelItem>Urgentes</KapiuaraPanelItem>
    </KapiuaraPanelList>
    <KapiuaraContextSections
      sections={[
        {
          id: "r",
          label: "Recientes",
          items: [{ id: "c1", label: "CERT-0001", detail: "Certificado", initials: "LA" }]
        }
      ]}
    />
    <KapiuaraPanelGroup
      label="Carpetas"
      icon={<svg />}
      badge="dot"
      badgeLabel="Hay novedades"
      items={[{ id: "u", label: "Urgentes" }]}
    />
  </KapiuaraContextSlot>
);

afterEach(() => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false })));

describe('KapiuaraContextSlot collapsedMode="mini" (DOM)', () => {
  it("plegado: tira de íconos; el nombre accesible conserva título y aviso, y el tooltip los muestra", async () => {
    const { container } = renderKapiuara(<Panel />);
    expect(slot()).toHaveClass("is-collapsed", "is-mini");
    const item = screen.getByRole("button", { name: "Mi trabajo 22 esperando tu acción" });
    expect(item).toHaveClass("kapiuara-ctxitem--mini");
    expect(item.querySelector(".kapiuara-navbadge--corner")).toHaveTextContent("22");
    expect(item).not.toHaveTextContent("›");
    expect(tipOf(item)).toHaveTextContent("Mi trabajo · 22 esperando tu acción");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin ícono muestra la inicial; un reciente, sus iniciales", () => {
    renderKapiuara(<Panel />);
    expect(
      screen.getByRole("button", { name: "Urgentes" }).querySelector(".kapiuara-ctxitem__initial")
    ).toHaveTextContent("U");
    expect(
      screen.getByRole("button", { name: "CERT-0001" }).querySelector(".kapiuara-ctxitem__initial")
    ).toHaveTextContent("LA");
  });

  it("clic en un ítem navega sin desplegar; la cabecera de un grupo despliega el panel y abre el grupo", async () => {
    const onItem = vi.fn();
    const onOpenChange = vi.fn();
    const { user } = renderKapiuara(<Panel onItem={onItem} onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: /Mi trabajo/ }));
    expect(onItem).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Carpetas Hay novedades" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
  });

  it("abierto, en modo hidden o en móvil, los ítems se dibujan normales", () => {
    const { rerender } = renderKapiuara(<Panel open />);
    expect(slot()).not.toHaveClass("is-mini");
    expect(screen.getByRole("button", { name: /Mi trabajo/ })).not.toHaveClass("kapiuara-ctxitem--mini");
    rerender(<Panel collapsedMode="hidden" />);
    expect(slot()).not.toHaveClass("is-mini");
    act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true }));
    rerender(<Panel />);
    expect(slot()).not.toHaveClass("is-mini");
  });

  it("KapiuaraContextPanel plegado en mini: botón de desplegar arriba y los ítems como íconos; tocar uno selecciona", async () => {
    const onSelect = vi.fn();
    const onCollapsedChange = vi.fn();
    const { user, rerender } = renderKapiuara(
      <KapiuaraContextPanel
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
    const aside = document.querySelector(".kapiuara-ctxpanel")!;
    expect(aside).toHaveClass("is-collapsed", "is-mini");
    expect(aside.firstElementChild).toHaveAccessibleName("Desplegar panel");
    await user.click(screen.getByRole("button", { name: "Alumnos 4 nuevos" }));
    expect(onSelect).toHaveBeenCalledWith("a");
    expect(onCollapsedChange).not.toHaveBeenCalled();
    rerender(
      <KapiuaraContextPanel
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
    const { user } = renderKapiuara(
      <KapiuaraContextSlot title="Sistemas" open={false} collapsedMode="mini">
        <KapiuaraContextSections
          onSelect={onSelect}
          sections={[{ id: "s", items: [{ id: "p", label: "Portal", href: "#portal", newTab: true }] }]}
        />
      </KapiuaraContextSlot>
    );
    const link = screen.getByRole("link", { name: "Portal (se abre en una pestaña nueva)" });
    expect(link).toHaveAttribute("href", "#portal");
    expect(link).toHaveClass("kapiuara-ctxitem--mini");
    await user.click(link);
    expect(onSelect).not.toHaveBeenCalled();
  });
});
