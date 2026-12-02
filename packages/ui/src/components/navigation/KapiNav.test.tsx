import { screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiNav, type KapiNavItem } from "./KapiNav";

const ITEMS: KapiNavItem[] = [
  { id: "inicio", label: "Inicio", href: "/inicio" },
  { id: "alumnos", label: "Alumnos", href: "/alumnos" },
  { id: "reportes", label: "Reportes", href: "/reportes" }
];

/** El `<Link>` de un router, en chico: dibuja un `<a>` y navega sin recargar. */
const FakeLink = ({ to, ...props }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a {...props} href={`#${to}`} />
);

describe("KapiNav", () => {
  it("es un <nav> con una lista de enlaces y marca el activo con aria-current=page", async () => {
    const { container } = renderKapi(<KapiNav aria-label="Secciones" items={ITEMS} activeId="alumnos" />);
    const nav = screen.getByRole("navigation", { name: "Secciones" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["Inicio", "Alumnos", "Reportes"]);
    expect(within(nav).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Alumnos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Alumnos" })).toHaveClass("kapi-nav__link", "is-active");
    expect(screen.getByRole("link", { name: "Inicio" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Inicio" })).toHaveAttribute("href", "/inicio");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin activeId no marca ninguno", () => {
    renderKapi(<KapiNav aria-label="Secciones" items={ITEMS} />);
    expect(document.querySelector("[aria-current]")).toBeNull();
  });

  it("underline es el default; cada variante escribe su clase en la raíz", () => {
    const { rerender } = renderKapi(<KapiNav aria-label="S" items={ITEMS} activeId="inicio" />);
    const nav = screen.getByRole("navigation");
    expect(nav).toHaveClass("kapi-nav", "kapi-nav--underline");
    rerender(<KapiNav aria-label="S" items={ITEMS} activeId="inicio" variant="pills" />);
    expect(nav).toHaveClass("kapi-nav--pills");
    rerender(<KapiNav aria-label="S" items={ITEMS} activeId="inicio" variant="tabs" />);
    expect(nav).toHaveClass("kapi-nav--tabs");
  });

  it("underline y pills dibujan el indicador deslizante (aria-hidden); tabs no", () => {
    const { rerender } = renderKapi(
      <KapiNav aria-label="S" items={ITEMS} activeId="inicio" variant="pills" />
    );
    const indicator = document.querySelector(".kapi-nav__indicator");
    expect(indicator).toHaveAttribute("aria-hidden", "true");
    expect(indicator).toHaveAttribute("data-slot", "nav-indicator");
    rerender(<KapiNav aria-label="S" items={ITEMS} activeId="inicio" variant="tabs" />);
    expect(document.querySelector(".kapi-nav__indicator")).toBeNull();
  });

  it("orientación, escala, reparto y tono llegan como modificadores", () => {
    renderKapi(
      <KapiNav
        aria-label="S"
        items={ITEMS}
        orientation="vertical"
        size="sm"
        justify="justified"
        tone="danger"
        className="mio"
      />
    );
    expect(screen.getByRole("navigation")).toHaveClass(
      "kapi-nav--vertical",
      "kapi-nav--sm",
      "kapi-nav--justified",
      "kapi-nav--danger",
      "mio"
    );
  });

  it("un enlace se recorre con Tab y el apagado sale del orden", async () => {
    const items: KapiNavItem[] = [
      ...ITEMS.slice(0, 2),
      { id: "x", label: "Cerrado", href: "/x", disabled: true }
    ];
    const { user } = renderKapi(<KapiNav aria-label="S" items={items} activeId="inicio" />);
    await user.tab();
    expect(screen.getByRole("link", { name: "Inicio" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Alumnos" })).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
    const apagado = screen.getByText("Cerrado").closest(".kapi-nav__link");
    expect(apagado).toHaveAttribute("aria-disabled", "true");
    expect(apagado).not.toHaveAttribute("href");
  });

  it("con render usa el <Link> del router: clases unidas, aria-current fijo y sin href propio", () => {
    const items: KapiNavItem[] = [
      { id: "/altas", label: "Altas", render: <FakeLink to="/altas" className="del-router" /> },
      { id: "/bajas", label: "Bajas", render: <FakeLink to="/bajas" /> }
    ];
    renderKapi(<KapiNav aria-label="S" items={items} activeId="/bajas" />);
    const altas = screen.getByRole("link", { name: "Altas" });
    expect(altas).toHaveClass("kapi-nav__link", "del-router");
    expect(altas).toHaveAttribute("href", "#/altas");
    expect(screen.getByRole("link", { name: "Bajas" })).toHaveAttribute("aria-current", "page");
  });

  it("un ítem sin href ni render es un botón que llama a onSelect", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(
      <KapiNav
        aria-label="Vista"
        items={[
          { id: "lista", label: "Lista" },
          { id: "tarjetas", label: "Tarjetas" },
          { id: "mapa", label: "Mapa", disabled: true }
        ]}
        activeId="lista"
        onSelect={onSelect}
        variant="pills"
      />
    );
    expect(screen.getByRole("button", { name: "Lista" })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "Tarjetas" }));
    expect(onSelect).toHaveBeenCalledWith("tarjetas");
    await user.click(screen.getByRole("button", { name: "Mapa" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("newTab abre en otra pestaña y lo avisa al lector; badge se suma al nombre", () => {
    renderKapi(
      <KapiNav
        aria-label="S"
        items={[
          { id: "ayuda", label: "Ayuda", href: "https://ejemplo.com", newTab: true },
          { id: "tramites", label: "Trámites", href: "/t", badge: 3, badgeLabel: "3 vencidos" }
        ]}
      />
    );
    const ayuda = screen.getByRole("link", { name: /Ayuda/ });
    expect(ayuda).toHaveAttribute("target", "_blank");
    expect(ayuda).toHaveAccessibleName("Ayuda (se abre en una pestaña nueva)");
    expect(screen.getByRole("link", { name: /Trámites/ })).toHaveAccessibleName(/3 vencidos/);
  });

  it("classNames suma clases por parte y cada parte lleva data-slot", () => {
    renderKapi(
      <KapiNav
        aria-label="S"
        items={ITEMS}
        activeId="inicio"
        classNames={{ root: "r", list: "l", item: "i", link: "k", indicator: "d" }}
      />
    );
    const nav = screen.getByRole("navigation");
    expect(nav).toHaveClass("kapi-nav", "r");
    expect(nav).toHaveAttribute("data-slot", "nav");
    expect(within(nav).getByRole("list")).toHaveClass("kapi-nav__list", "l");
    expect(within(nav).getAllByRole("listitem")[0]).toHaveClass("kapi-nav__item", "i");
    expect(screen.getByRole("link", { name: "Inicio" })).toHaveClass("kapi-nav__link", "k");
    expect(nav.querySelector(".kapi-nav__indicator")).toHaveClass("d");
  });

  it('con data-motion="reduced" sigue marcando el activo (el movimiento lo apaga el CSS, no el JS)', () => {
    const { container } = renderKapi(
      <KapiNav aria-label="S" items={ITEMS} activeId="reportes" variant="pills" />
    );
    (container as HTMLElement).setAttribute("data-motion", "reduced");
    expect(screen.getByRole("link", { name: "Reportes" })).toHaveAttribute("aria-current", "page");
    expect(document.querySelector(".kapi-nav__indicator")).toHaveClass("is-visible");
  });

  it("pasa los atributos nativos y el ref al <nav>", () => {
    let node: HTMLElement | null = null;
    renderKapi(
      <KapiNav
        aria-label="S"
        id="principal"
        data-x="1"
        items={ITEMS}
        ref={(el) => {
          node = el;
        }}
      />
    );
    const nav = screen.getByRole("navigation");
    expect(nav).toHaveAttribute("id", "principal");
    expect(nav).toHaveAttribute("data-x", "1");
    expect(node).toBe(nav);
  });
});
