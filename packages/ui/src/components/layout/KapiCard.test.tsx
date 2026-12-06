import { screen } from "@testing-library/react";
import { createRef, type AnchorHTMLAttributes, type Ref } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCard } from "./KapiCard";

describe("KapiCard interactive (DOM)", () => {
  it("por defecto no es interactiva: ni la clase del lift ni cursor", () => {
    const { container } = renderKapi(<KapiCard title="Materias">contenido</KapiCard>);
    expect(container.querySelector(".kapi-card")).not.toHaveClass("kapi-card--interactive");
  });

  it("con `interactive` agrega la clase del hover-lift en la raíz, sin tocar la estructura", () => {
    const { container } = renderKapi(
      <KapiCard interactive title="Plan de estudios">
        contenido
      </KapiCard>
    );
    const card = container.querySelector(".kapi-card");
    expect(card).toHaveClass("kapi-card--interactive");
    // Sigue siendo presentación: no se inventa rol ni foco (los pone el consumidor).
    expect(card).not.toHaveAttribute("role");
    expect(card).not.toHaveAttribute("tabindex");
    expect(screen.getByText("Plan de estudios")).toBeInTheDocument();
    expect(card).toHaveTextContent("contenido");
  });

  it("no rompe el passthrough: el rol y el handler del consumidor quedan en la raíz", async () => {
    const { container } = renderKapi(
      <KapiCard interactive role="button" tabIndex={0} aria-label="Abrir plan">
        contenido
      </KapiCard>
    );
    const card = screen.getByRole("button", { name: "Abrir plan" });
    expect(card).toHaveClass("kapi-card--interactive");
    expect(await axe(container)).toHaveNoViolations();
  });
});

/** `<Link>` de un router cualquiera: un componente, no un elemento, que dibuja un `<a>`. */
const RouterLink = ({
  to,
  ref,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; ref?: Ref<HTMLAnchorElement> }) => (
  <a ref={ref} href={to} {...rest} />
);

describe("KapiCard render", () => {
  it("sin `render` sigue siendo un `<div>`", () => {
    const { container } = renderKapi(<KapiCard title="Materias">contenido</KapiCard>);
    expect(container.querySelector(".kapi-card")!.tagName).toBe("DIV");
  });

  it("`render={<a href>}` dibuja la card como enlace, con su cabecera, cuerpo y clases", () => {
    renderKapi(
      <KapiCard title="Expediente 412" footer="Abierto" render={<a href="/expedientes/412" />}>
        Pedido de equivalencias
      </KapiCard>
    );
    const link = screen.getByRole("link", { name: /Expediente 412/ });
    expect(link).toHaveAttribute("href", "/expedientes/412");
    expect(link).toHaveClass("kapi-card", "kapi-panelcard");
    expect(link.querySelector(".kapi-panelcard__head")).toHaveTextContent("Expediente 412");
    expect(link.querySelector(".kapi-card__body")).toHaveTextContent("Pedido de equivalencias");
    expect(link.querySelector(".kapi-card__foot")).toHaveTextContent("Abierto");
  });

  it("el `<Link>` del router recibe las clases, el passthrough y el `ref`", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(
      <KapiCard
        ref={ref}
        interactive
        className="mia"
        data-testid="card"
        render={<RouterLink to="/alumnos/7" className="del-link" />}
      >
        Ana Pérez
      </KapiCard>
    );
    const link = screen.getByRole("link", { name: "Ana Pérez" });
    expect(link).toHaveAttribute("href", "/alumnos/7");
    expect(link).toHaveClass("kapi-card", "kapi-card--interactive", "mia", "del-link");
    expect(link).toHaveAttribute("data-testid", "card");
    expect(ref.current).toBe(link);
  });

  it("`render={<article />}` cambia el elemento sin cambiar el contenido", () => {
    renderKapi(
      <KapiCard title="Novedades" aria-label="Novedades" render={<article />}>
        texto
      </KapiCard>
    );
    const article = screen.getByRole("article", { name: "Novedades" });
    expect(article).toHaveClass("kapi-card");
    expect(article).toHaveTextContent("texto");
  });

  it("el handler del elemento corre primero y su `preventDefault` frena el de la card", async () => {
    const orden: string[] = [];
    const deLaCard = vi.fn(() => orden.push("card"));
    const delLink = vi.fn((e: { preventDefault: () => void }) => {
      e.preventDefault();
      orden.push("link");
    });
    const { user } = renderKapi(
      <KapiCard onClick={deLaCard} render={<a href="/x" onClick={delLink} />}>
        Ir
      </KapiCard>
    );
    await user.click(screen.getByRole("link", { name: "Ir" }));
    // `preventDefault` del consumidor frena el interno: es la regla de passthrough del resto.
    expect(orden).toEqual(["link"]);
  });

  it("una card enlace no tiene violaciones de axe", async () => {
    const { container } = renderKapi(
      <KapiCard title="Expediente 412" render={<RouterLink to="/expedientes/412" />}>
        Pedido de equivalencias
      </KapiCard>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("titleAs pone el título en el esquema de la página; sin él es un span", () => {
    const { rerender } = renderKapi(<KapiCard title="Aranceles">x</KapiCard>);
    expect(screen.queryByRole("heading")).toBeNull();
    rerender(
      <KapiCard title="Aranceles" titleAs="h3">
        x
      </KapiCard>
    );
    const h = screen.getByRole("heading", { level: 3, name: "Aranceles" });
    expect(h.parentElement).toHaveClass("kapi-panelcard__head");
    expect(h.parentElement?.firstElementChild).toBe(h);
  });
});
