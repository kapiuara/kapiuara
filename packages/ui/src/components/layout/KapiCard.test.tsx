import { readFileSync } from "node:fs";
import { join } from "node:path";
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

describe("KapiCard tone y borde", () => {
  it("sin `tone` ni `bordered` no suma clases de borde", () => {
    const { container } = renderKapi(<KapiCard title="Materias">x</KapiCard>);
    const card = container.querySelector(".kapi-card");
    expect(card?.className).not.toMatch(/kapi-card--(tone|bordered)/);
  });

  it("`tone` pone la clase del tono en la raíz y no cambia la estructura ni el rol", async () => {
    const { container } = renderKapi(
      <KapiCard title="Deuda pendiente" titleAs="h2" tone="warning">
        Tienes dos cuotas vencidas.
      </KapiCard>
    );
    const card = container.querySelector(".kapi-card");
    expect(card).toHaveClass("kapi-panelcard", "kapi-card--tone-warning");
    expect(card).not.toHaveAttribute("role");
    expect(screen.getByRole("heading", { level: 2, name: "Deuda pendiente" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("`tone` se marca con un punto por defecto, sin nodos extra ni texto para lectores", () => {
    const { container } = renderKapi(
      <KapiCard title="Deuda pendiente" tone="warning">
        x
      </KapiCard>
    );
    const card = container.querySelector(".kapi-card");
    expect(card).toHaveClass("kapi-card--tone-warning", "kapi-card--mark-dot");
    expect(card?.querySelector('[data-slot="card-title"]')).toHaveTextContent(/^Deuda pendiente$/);
    expect(card?.querySelectorAll("[aria-hidden]")).toHaveLength(0);
  });

  it("`toneMark` elige outline o stripe, y se combina con `selected` e `interactive`", () => {
    const { container } = renderKapi(
      <>
        <KapiCard tone="danger" toneMark="outline" selected>
          a
        </KapiCard>
        <KapiCard tone="danger" toneMark="stripe" interactive>
          b
        </KapiCard>
        <KapiCard toneMark="stripe">c</KapiCard>
      </>
    );
    const [outline, stripe, sinTono] = container.querySelectorAll(".kapi-card");
    expect(outline).toHaveClass("kapi-card--mark-outline", "kapi-card--selected");
    expect(outline).not.toHaveClass("kapi-card--mark-dot");
    expect(stripe).toHaveClass("kapi-card--mark-stripe", "kapi-card--interactive");
    expect(sinTono?.className).not.toMatch(/kapi-card--mark-/);
  });

  it("`bordered` dibuja el borde neutro y se combina con `selected`", () => {
    const { container } = renderKapi(
      <KapiCard bordered selected>
        x
      </KapiCard>
    );
    expect(container.querySelector(".kapi-card")).toHaveClass("kapi-card--bordered", "kapi-card--selected");
  });

  it("el CSS expone `--kapi-card-padding` y `--kapi-card-border` y tiñe cada tono con sus tokens", () => {
    const css = readFileSync(join(__dirname, "KapiCard.css"), "utf8");
    expect(css).toContain("var(--kapi-card-padding,");
    expect(css).toContain("var(--kapi-card-border,");
    for (const tone of ["primary", "success", "info", "warning", "danger"]) {
      expect(css).toContain(`.kapi-card--tone-${tone}`);
      expect(css).toContain(`var(--kapi-${tone}-border)`);
    }
  });

  it("una card dibujada como <button> no hereda el borde nativo del botón", () => {
    const css = readFileSync(join(__dirname, "KapiCard.css"), "utf8");
    const rule = /button\.kapi-panelcard \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rule).toMatch(/border:\s*0;/);
    // `bordered` sigue ganando: su regla es más específica que la del botón.
    expect(css).toContain(".kapi-panelcard.kapi-card--bordered {");
  });
});
