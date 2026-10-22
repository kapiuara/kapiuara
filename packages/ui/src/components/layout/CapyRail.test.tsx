import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyRail } from "./CapyRail";

const items = [
  { id: "home", label: "Inicio", icon: null, pinned: "start" as const },
  { id: "a", label: "Uno", icon: null },
  { separator: true as const },
  { id: "b", label: "Dos", icon: null },
  { id: "cfg", label: "Configuración", icon: null, pinned: "end" as const }
];

const zoneOf = (name: string) =>
  screen.getByRole("button", { name }).closest(".capy-rail__start, .capy-rail__scroll, .capy-rail__end");

describe("CapyRail (DOM)", () => {
  it("los ítems con `pinned` van a las zonas fijas y el resto a la zona que scrollea", () => {
    renderSuave(<CapyRail items={items} brand="C" footer={<button type="button">Cuenta</button>} />);
    expect(zoneOf("Inicio")).toHaveClass("capy-rail__start");
    expect(zoneOf("Uno")).toHaveClass("capy-rail__scroll");
    expect(zoneOf("Dos")).toHaveClass("capy-rail__scroll");
    expect(zoneOf("Configuración")).toHaveClass("capy-rail__end");
    // Logo y footer quedan fuera de la zona que scrollea.
    const scroll = document.querySelector(".capy-rail__scroll")!;
    expect(scroll).not.toContainElement(screen.getByText("C"));
    expect(scroll).not.toContainElement(screen.getByRole("button", { name: "Cuenta" }));
    expect(scroll.querySelector('[role="separator"]')).not.toBeNull();
  });

  it("sin ítems fijos no dibuja zonas vacías", () => {
    renderSuave(<CapyRail items={[{ id: "a", label: "Uno", icon: null }]} />);
    expect(document.querySelector(".capy-rail__start")).toBeNull();
    expect(document.querySelector(".capy-rail__end")).toBeNull();
  });

  it("un ítem fijo activo se marca y selecciona igual que uno del medio", async () => {
    const onSelect = vi.fn();
    const { user, container } = renderSuave(<CapyRail items={items} activeId="cfg" onSelect={onSelect} />);
    expect(screen.getByRole("button", { name: "Configuración" })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "Inicio" }));
    expect(onSelect).toHaveBeenLastCalledWith("home");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("la píldora deslizante se oculta cuando el activo pasa a un ítem fijo", () => {
    const { rerender, container } = renderSuave(<CapyRail items={items} activeId="a" />);
    const pill = () => container.querySelector(".capy-rail__indicator");
    expect(pill()).toHaveClass("is-visible");
    rerender(<CapyRail items={items} activeId="cfg" />);
    expect(pill()).toBeInTheDocument();
    expect(pill()).not.toHaveClass("is-visible");
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  it("un divisor con `pinned` va a su zona fija", () => {
    renderSuave(
      <CapyRail
        items={[
          { id: "a", label: "Uno", icon: null },
          { separator: true, pinned: "end" },
          { id: "cfg", label: "Configuración", icon: null, pinned: "end" }
        ]}
      />
    );
    expect(document.querySelector(".capy-rail__end [role='separator']")).not.toBeNull();
    expect(document.querySelector(".capy-rail__scroll [role='separator']")).toBeNull();
  });

  it("badge: burbuja en el ícono y el aviso suma al nombre del ítem (labeled y compact)", async () => {
    const withBadge = [
      {
        id: "a",
        label: "Trámites",
        icon: null,
        badge: 3,
        badgeTone: "danger" as const,
        badgeLabel: "3 vencidos"
      },
      { id: "b", label: "Avisos", icon: null, badge: "dot" as const },
      { id: "c", label: "Vacío", icon: null, badge: 0 }
    ];
    const { container, rerender } = renderSuave(<CapyRail items={withBadge} />);
    expect(screen.getByRole("button", { name: "Trámites 3 vencidos" })).toBeInTheDocument();
    const bubble = screen.getByRole("button", { name: /Trámites/ }).querySelector(".capy-navbadge")!;
    expect(bubble).toHaveClass("capy-navbadge--corner", "capy-badge--danger");
    expect(bubble).toHaveTextContent("3");
    expect(
      screen.getByRole("button", { name: "Avisos" }).querySelector(".capy-navbadge--dot")
    ).not.toBeNull();
    expect(screen.getByRole("button", { name: "Vacío" }).querySelector(".capy-navbadge")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
    rerender(<CapyRail items={withBadge} variant="compact" />);
    expect(screen.getByRole("button", { name: "Trámites 3 vencidos" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Trámites 3 vencidos" }).querySelector(".capy-navbadge__sr")
    ).toBeNull();
  });

  it("badge en un ítem enlace del rail", () => {
    renderSuave(
      <CapyRail
        items={[
          {
            id: "p",
            label: "Portal",
            icon: null,
            href: "https://example.org",
            external: true,
            badge: "dot",
            badgeLabel: "Novedades"
          }
        ]}
      />
    );
    const link = screen.getByRole("link", { name: /Portal/ });
    expect(link).toHaveAccessibleName("Portal Novedades");
    expect(link.querySelector(".capy-navbadge--dot.capy-navbadge--corner")).not.toBeNull();
  });
});
