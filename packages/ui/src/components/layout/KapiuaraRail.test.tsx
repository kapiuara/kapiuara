import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraRail } from "./KapiuaraRail";

const items = [
  { id: "home", label: "Inicio", icon: null, pinned: "start" as const },
  { id: "a", label: "Uno", icon: null },
  { separator: true as const },
  { id: "b", label: "Dos", icon: null },
  { id: "cfg", label: "Configuración", icon: null, pinned: "end" as const }
];

const zoneOf = (name: string) =>
  screen
    .getByRole("button", { name })
    .closest(".kapiuara-rail__start, .kapiuara-rail__scroll, .kapiuara-rail__end");

describe("KapiuaraRail (DOM)", () => {
  it("los ítems con `pinned` van a las zonas fijas y el resto a la zona que scrollea", () => {
    renderKapiuara(<KapiuaraRail items={items} brand="C" footer={<button type="button">Cuenta</button>} />);
    expect(zoneOf("Inicio")).toHaveClass("kapiuara-rail__start");
    expect(zoneOf("Uno")).toHaveClass("kapiuara-rail__scroll");
    expect(zoneOf("Dos")).toHaveClass("kapiuara-rail__scroll");
    expect(zoneOf("Configuración")).toHaveClass("kapiuara-rail__end");
    // Logo y footer quedan fuera de la zona que scrollea.
    const scroll = document.querySelector(".kapiuara-rail__scroll")!;
    expect(scroll).not.toContainElement(screen.getByText("C"));
    expect(scroll).not.toContainElement(screen.getByRole("button", { name: "Cuenta" }));
    expect(scroll.querySelector('[role="separator"]')).not.toBeNull();
  });

  it("sin ítems fijos no dibuja zonas vacías", () => {
    renderKapiuara(<KapiuaraRail items={[{ id: "a", label: "Uno", icon: null }]} />);
    expect(document.querySelector(".kapiuara-rail__start")).toBeNull();
    expect(document.querySelector(".kapiuara-rail__end")).toBeNull();
  });

  it("un ítem fijo activo se marca y selecciona igual que uno del medio", async () => {
    const onSelect = vi.fn();
    const { user, container } = renderKapiuara(
      <KapiuaraRail items={items} activeId="cfg" onSelect={onSelect} />
    );
    expect(screen.getByRole("button", { name: "Configuración" })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "Inicio" }));
    expect(onSelect).toHaveBeenLastCalledWith("home");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("la píldora deslizante se oculta cuando el activo pasa a un ítem fijo", () => {
    const { rerender, container } = renderKapiuara(<KapiuaraRail items={items} activeId="a" />);
    const pill = () => container.querySelector(".kapiuara-rail__indicator");
    expect(pill()).toHaveClass("is-visible");
    rerender(<KapiuaraRail items={items} activeId="cfg" />);
    expect(pill()).toBeInTheDocument();
    expect(pill()).not.toHaveClass("is-visible");
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  it("un divisor con `pinned` va a su zona fija", () => {
    renderKapiuara(
      <KapiuaraRail
        items={[
          { id: "a", label: "Uno", icon: null },
          { separator: true, pinned: "end" },
          { id: "cfg", label: "Configuración", icon: null, pinned: "end" }
        ]}
      />
    );
    expect(document.querySelector(".kapiuara-rail__end [role='separator']")).not.toBeNull();
    expect(document.querySelector(".kapiuara-rail__scroll [role='separator']")).toBeNull();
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
    const { container, rerender } = renderKapiuara(<KapiuaraRail items={withBadge} />);
    expect(screen.getByRole("button", { name: "Trámites 3 vencidos" })).toBeInTheDocument();
    const bubble = screen.getByRole("button", { name: /Trámites/ }).querySelector(".kapiuara-navbadge")!;
    expect(bubble).toHaveClass("kapiuara-navbadge--corner", "kapiuara-badge--danger");
    expect(bubble).toHaveTextContent("3");
    expect(
      screen.getByRole("button", { name: "Avisos" }).querySelector(".kapiuara-navbadge--dot")
    ).not.toBeNull();
    expect(screen.getByRole("button", { name: "Vacío" }).querySelector(".kapiuara-navbadge")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
    rerender(<KapiuaraRail items={withBadge} variant="compact" />);
    expect(screen.getByRole("button", { name: "Trámites 3 vencidos" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Trámites 3 vencidos" }).querySelector(".kapiuara-navbadge__sr")
    ).toBeNull();
  });

  it("badge en un ítem enlace del rail", () => {
    renderKapiuara(
      <KapiuaraRail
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
    expect(link.querySelector(".kapiuara-navbadge--dot.kapiuara-navbadge--corner")).not.toBeNull();
  });
});
