import { screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRef, type AnchorHTMLAttributes, type Ref } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiBottomNav, type KapiBottomNavItem } from "./KapiBottomNav";

const RouterLink = ({
  to,
  ref,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; ref?: Ref<HTMLAnchorElement> }) => (
  <a ref={ref} href={to} {...rest} />
);

const ICON = <svg data-testid="ico" />;
const ITEMS: KapiBottomNavItem<"inicio" | "apps" | "perfil">[] = [
  { id: "inicio", label: "Inicio", icon: ICON },
  { id: "apps", label: "Apps", icon: ICON, badge: 3, badgeLabel: "3 novedades" },
  { id: "perfil", label: "Perfil", icon: ICON }
];

describe("KapiBottomNav", () => {
  it("es un `<nav>` con nombre propio por defecto; `aria-label` lo pisa", async () => {
    const { container, rerender } = renderKapi(<KapiBottomNav items={ITEMS} activeId="inicio" />);
    expect(screen.getByRole("navigation", { name: "Navegación principal" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    rerender(<KapiBottomNav items={ITEMS} aria-label="Secciones" />);
    expect(screen.getByRole("navigation", { name: "Secciones" })).toBeInTheDocument();
  });

  it("el nombre por defecto sale del provider (clave `bottomNav`)", () => {
    renderKapi(
      <KapiLocaleProvider locale="en" labels={{ bottomNav: { navigation: "Main" } }}>
        <KapiBottomNav items={ITEMS} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
  });

  it("sin destino cada ítem es un botón que llama a `onSelect(id)`; el activo lleva `aria-current`", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<KapiBottomNav items={ITEMS} activeId="perfil" onSelect={onSelect} />);
    const perfil = screen.getByRole("button", { name: "Perfil" });
    expect(perfil).toHaveAttribute("aria-current", "page");
    expect(perfil).toHaveClass("is-active");
    expect(screen.getByRole("button", { name: "Inicio" })).not.toHaveAttribute("aria-current");
    await user.click(screen.getByRole("button", { name: "Inicio" }));
    expect(onSelect).toHaveBeenCalledWith("inicio");
  });

  it("ícono arriba (decorativo) y etiqueta corta abajo, dentro del mismo accionable", () => {
    renderKapi(<KapiBottomNav items={ITEMS} />);
    const inicio = screen.getByRole("button", { name: "Inicio" });
    const icon = inicio.querySelector('[data-slot="bottomNav-icon"]')!;
    const label = inicio.querySelector('[data-slot="bottomNav-label"]')!;
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(label).toHaveTextContent("Inicio");
  });

  it("el aviso es un `KapiNavBadge` en la esquina del ícono y suma su texto al nombre", () => {
    renderKapi(<KapiBottomNav items={ITEMS} />);
    const apps = screen.getByRole("button", { name: "Apps 3 novedades" });
    expect(apps.querySelector('[data-slot="bottomNav-icon"] .kapi-navbadge--corner')).not.toBeNull();
  });

  it("`href` dibuja enlaces nativos; `render`, el `<Link>` del router; ninguno llama a `onSelect`", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(
      <KapiBottomNav
        onSelect={onSelect}
        activeId="b"
        items={[
          { id: "a", label: "Alfa", icon: ICON, href: "/a" },
          { id: "b", label: "Beta", icon: ICON, render: <RouterLink to="/b" /> }
        ]}
      />
    );
    expect(screen.getByRole("link", { name: "Alfa" })).toHaveAttribute("href", "/a");
    const beta = screen.getByRole("link", { name: "Beta" });
    expect(beta).toHaveAttribute("href", "/b");
    expect(beta).toHaveAttribute("aria-current", "page");
    await user.click(beta);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("un ítem `disabled` no se elige", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(
      <KapiBottomNav onSelect={onSelect} items={[{ id: "a", label: "Alfa", icon: ICON, disabled: true }]} />
    );
    const alfa = screen.getByRole("button", { name: "Alfa" });
    expect(alfa).toBeDisabled();
    await user.click(alfa);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("passthrough y `ref` en el `<nav>`, con las clases de posición y de corte", () => {
    const ref = createRef<HTMLElement>();
    renderKapi(
      <KapiBottomNav
        ref={ref}
        items={ITEMS}
        className="mia"
        id="abajo"
        data-testid="bn"
        hideFrom="lg"
        position="sticky"
      />
    );
    const nav = screen.getByRole("navigation");
    expect(ref.current).toBe(nav);
    expect(nav).toHaveClass("kapi-bottomnav", "kapi-bottomnav--sticky", "kapi-bottomnav--hide-lg", "mia");
    expect(nav).toHaveAttribute("id", "abajo");
    expect(nav).toHaveAttribute("data-testid", "bn");
    expect(nav).toHaveAttribute("data-slot", "bottomNav");
  });
});

/* jsdom no aplica CSS: el contrato de posición (fija abajo con safe-area, oculta por corte, y la
   variable que el contenido usa para no quedar tapado) se fija leyendo la hoja. */
describe("KapiBottomNav.css", () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiBottomNav.css"), "utf8");
  const flat = css.replace(/\s+/g, " ");

  it("fija abajo con el área segura del celular", () => {
    expect(flat).toMatch(/\.kapi-bottomnav--fixed \{[^}]*position: fixed;[^}]*bottom: 0;/);
    expect(flat).toMatch(/\.kapi-bottomnav \{[^}]*padding-bottom: env\(safe-area-inset-bottom\)/);
  });

  it("se oculta desde cada corte", () => {
    expect(flat).toMatch(/@media \(min-width: 481px\) \{ \.kapi \.kapi-bottomnav--hide-sm \{ display: none;/);
    expect(flat).toMatch(/@media \(min-width: 769px\) \{ \.kapi \.kapi-bottomnav--hide-md \{ display: none;/);
    expect(flat).toMatch(
      /@media \(min-width: 1025px\) \{ \.kapi \.kapi-bottomnav--hide-lg \{ display: none;/
    );
  });

  it("expone `--kapi-bottomnav-space` en la raíz mientras la barra fija está visible", () => {
    expect(flat).toMatch(
      /\.kapi:has\(\.kapi-bottomnav--fixed\) \{[^}]*--kapi-bottomnav-space: calc\(var\(--kapi-bottomnav-h\) \+ env\(safe-area-inset-bottom\)\)/
    );
    expect(flat).toMatch(
      /@media \(min-width: 769px\) \{[^@]*\.kapi:has\(\.kapi-bottomnav--fixed\.kapi-bottomnav--hide-md\) \{ --kapi-bottomnav-space: 0px;/
    );
  });
});
