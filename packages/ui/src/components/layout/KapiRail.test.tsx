import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiRail } from "./KapiRail";

const items = [
  { id: "home", label: "Inicio", icon: null, pinned: "start" as const },
  { id: "a", label: "Uno", icon: null },
  { separator: true as const },
  { id: "b", label: "Dos", icon: null },
  { id: "cfg", label: "Configuración", icon: null, pinned: "end" as const }
];

const zoneOf = (name: string) =>
  screen.getByRole("button", { name }).closest(".kapi-rail__start, .kapi-rail__scroll, .kapi-rail__end");

describe("KapiRail (DOM)", () => {
  it("los ítems con `pinned` van a las zonas fijas y el resto a la zona que scrollea", () => {
    renderKapi(<KapiRail items={items} brand="C" footer={<button type="button">Cuenta</button>} />);
    expect(zoneOf("Inicio")).toHaveClass("kapi-rail__start");
    expect(zoneOf("Uno")).toHaveClass("kapi-rail__scroll");
    expect(zoneOf("Dos")).toHaveClass("kapi-rail__scroll");
    expect(zoneOf("Configuración")).toHaveClass("kapi-rail__end");
    // Logo y footer quedan fuera de la zona que scrollea.
    const scroll = document.querySelector(".kapi-rail__scroll")!;
    expect(scroll).not.toContainElement(screen.getByText("C"));
    expect(scroll).not.toContainElement(screen.getByRole("button", { name: "Cuenta" }));
    expect(scroll.querySelector('[role="separator"]')).not.toBeNull();
  });

  it("sin ítems fijos no dibuja zonas vacías", () => {
    renderKapi(<KapiRail items={[{ id: "a", label: "Uno", icon: null }]} />);
    expect(document.querySelector(".kapi-rail__start")).toBeNull();
    expect(document.querySelector(".kapi-rail__end")).toBeNull();
  });

  it("un ítem fijo activo se marca y selecciona igual que uno del medio", async () => {
    const onSelect = vi.fn();
    const { user, container } = renderKapi(<KapiRail items={items} activeId="cfg" onSelect={onSelect} />);
    expect(screen.getByRole("button", { name: "Configuración" })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "Inicio" }));
    expect(onSelect).toHaveBeenLastCalledWith("home");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("la píldora deslizante se oculta cuando el activo pasa a un ítem fijo", () => {
    const { rerender, container } = renderKapi(<KapiRail items={items} activeId="a" />);
    const pill = () => container.querySelector(".kapi-rail__indicator");
    expect(pill()).toHaveClass("is-visible");
    rerender(<KapiRail items={items} activeId="cfg" />);
    expect(pill()).toBeInTheDocument();
    expect(pill()).not.toHaveClass("is-visible");
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  it("un divisor con `pinned` va a su zona fija", () => {
    renderKapi(
      <KapiRail
        items={[
          { id: "a", label: "Uno", icon: null },
          { separator: true, pinned: "end" },
          { id: "cfg", label: "Configuración", icon: null, pinned: "end" }
        ]}
      />
    );
    expect(document.querySelector(".kapi-rail__end [role='separator']")).not.toBeNull();
    expect(document.querySelector(".kapi-rail__scroll [role='separator']")).toBeNull();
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
    const { container, rerender } = renderKapi(<KapiRail items={withBadge} />);
    expect(screen.getByRole("button", { name: "Trámites 3 vencidos" })).toBeInTheDocument();
    const bubble = screen.getByRole("button", { name: /Trámites/ }).querySelector(".kapi-navbadge")!;
    expect(bubble).toHaveClass("kapi-navbadge--corner", "kapi-badge--danger");
    expect(bubble).toHaveTextContent("3");
    expect(
      screen.getByRole("button", { name: "Avisos" }).querySelector(".kapi-navbadge--dot")
    ).not.toBeNull();
    expect(screen.getByRole("button", { name: "Vacío" }).querySelector(".kapi-navbadge")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
    rerender(<KapiRail items={withBadge} variant="compact" />);
    expect(screen.getByRole("button", { name: "Trámites 3 vencidos" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Trámites 3 vencidos" }).querySelector(".kapi-navbadge__sr")
    ).toBeNull();
  });

  it("badge en un ítem enlace del rail", () => {
    renderKapi(
      <KapiRail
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
    expect(link.querySelector(".kapi-navbadge--dot.kapi-navbadge--corner")).not.toBeNull();
  });
});

/*
 * jsdom no tiene layout: `scrollHeight`/`clientHeight` valen 0 y los bordes dan siempre `false`. Se simula
 * la geometría con getters en el prototipo, sólo para la zona que scrollea (así vale ya en la primera
 * medición, que es sincrónica). Lo que esto NO prueba: que el degradé se vea, que quede por encima de los
 * ítems ni que no tape la píldora; eso lo cubre la regresión visual.
 */
describe("KapiRail (DOM, aviso de scroll con geometría simulada)", () => {
  const geo = { clientHeight: 300, scrollHeight: 900 };
  const onScrollZone = (el: HTMLElement) => el.classList.contains("kapi-rail__scroll");

  beforeEach(() => {
    for (const key of Object.keys(geo) as Array<keyof typeof geo>) {
      Object.defineProperty(HTMLElement.prototype, key, {
        configurable: true,
        get(this: HTMLElement) {
          return onScrollZone(this) ? geo[key] : 0;
        }
      });
    }
  });
  afterEach(() => {
    for (const key of Object.keys(geo)) {
      // Restaura el getter de jsdom (devuelve 0).
      Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get: () => 0 });
    }
    geo.clientHeight = 300;
    geo.scrollHeight = 900;
  });

  const shade = (edge: "start" | "end") => document.querySelector<HTMLElement>(`.kapi-rail__shade--${edge}`)!;
  const scrollTo = async (top: number) => {
    const zone = document.querySelector<HTMLElement>(".kapi-rail__scroll")!;
    zone.scrollTop = top;
    await act(async () => {
      fireEvent.scroll(zone);
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    });
  };

  it("al inicio avisa sólo hacia abajo; en medio, hacia los dos lados; al fondo, sólo hacia arriba", async () => {
    renderKapi(<KapiRail items={items} />);
    expect(shade("start")).not.toHaveClass("is-visible");
    expect(shade("end")).toHaveClass("is-visible");
    await scrollTo(300);
    expect(shade("start")).toHaveClass("is-visible");
    expect(shade("end")).toHaveClass("is-visible");
    await scrollTo(600);
    expect(shade("start")).toHaveClass("is-visible");
    expect(shade("end")).not.toHaveClass("is-visible");
  });

  it("sin desborde no avisa en ningún lado", () => {
    geo.scrollHeight = 300;
    renderKapi(<KapiRail items={items} />);
    expect(shade("start")).not.toHaveClass("is-visible");
    expect(shade("end")).not.toHaveClass("is-visible");
  });

  it("los degradés son decorativos y no entran al árbol de accesibilidad", async () => {
    const { container } = renderKapi(<KapiRail items={items} />);
    expect(shade("start")).toHaveAttribute("aria-hidden", "true");
    expect(shade("end")).toHaveAttribute("aria-hidden", "true");
    expect(await axe(container)).toHaveNoViolations();
  });
});
