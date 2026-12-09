import { screen } from "@testing-library/react";
import { createRef, type AnchorHTMLAttributes, type Ref } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiProductCard, KapiProductCardSkeleton } from "./KapiProductCard";

const RouterLink = ({
  to,
  ref,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; ref?: Ref<HTMLAnchorElement> }) => (
  <a ref={ref} href={to} {...rest} />
);

describe("KapiProductCard", () => {
  it("el nombre accesible de la acción es SÓLO el nombre del producto; la bajada la describe", async () => {
    const { container } = renderKapi(
      <KapiProductCard name="Biblioteca" description="Préstamos y reservas" href="/biblioteca" />
    );
    const link = screen.getByRole("link", { name: "Biblioteca" });
    expect(link).toHaveAttribute("href", "/biblioteca");
    expect(link).toHaveAccessibleDescription("Préstamos y reservas");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `logo` dibuja la imagen decorativa (el nombre ya es texto) en el área de medios", () => {
    const { container } = renderKapi(
      <KapiProductCard name="Biblioteca" logo="/logos/biblioteca.svg" href="/biblioteca" />
    );
    const media = container.querySelector('[data-slot="productCard-media"]')!;
    expect(media).toHaveAttribute("aria-hidden", "true");
    const img = media.querySelector("img")!;
    expect(img).toHaveAttribute("src", "/logos/biblioteca.svg");
    expect(img).toHaveAttribute("alt", "");
  });

  it("sin logo usa el ícono y, sin ícono, la inicial del nombre en un recuadro", () => {
    const { container, rerender } = renderKapi(
      <KapiProductCard name="biblioteca" icon={<svg data-testid="icono" />} />
    );
    expect(screen.getByTestId("icono").closest(".kapi-icontile")).not.toBeNull();
    rerender(<KapiProductCard name="biblioteca" />);
    expect(container.querySelector(".kapi-icontile")).toHaveTextContent("B");
  });

  it("insignias en la esquina y acciones del pie que siguen siendo botones fuera del enlace", async () => {
    const fav = vi.fn();
    const { user } = renderKapi(
      <KapiProductCard
        name="Biblioteca"
        href="/biblioteca"
        badges={<span>Nueva</span>}
        actions={
          <button type="button" onClick={fav}>
            Favorita
          </button>
        }
      />
    );
    expect(screen.getByText("Nueva").closest('[data-slot="productCard-badges"]')).not.toBeNull();
    const link = screen.getByRole("link", { name: "Biblioteca" });
    expect(link.contains(screen.getByRole("button", { name: "Favorita" }))).toBe(false);
    await user.click(screen.getByRole("button", { name: "Favorita" }));
    expect(fav).toHaveBeenCalledTimes(1);
  });

  it("`unavailable` marca la card, lo dice en texto y lo suma a la descripción de la acción", () => {
    const { container } = renderKapi(
      <KapiProductCard name="Biblioteca" description="Préstamos" href="/biblioteca" unavailable />
    );
    expect(container.querySelector(".kapi-productcard")).toHaveClass("kapi-productcard--unavailable");
    const link = screen.getByRole("link", { name: "Biblioteca" });
    expect(link).toHaveAccessibleDescription("No disponible Préstamos");
  });

  it("el texto de no disponible se traduce con `labels`", () => {
    renderKapi(
      <KapiProductCard name="Biblioteca" href="/b" unavailable labels={{ unavailable: "Unavailable" }} />
    );
    expect(screen.getByRole("link", { name: "Biblioteca" })).toHaveAccessibleDescription("Unavailable");
  });

  it("con `onClick` la acción es un botón; con `render`, el `<Link>` del router", async () => {
    const open = vi.fn();
    const { user, rerender } = renderKapi(<KapiProductCard name="Biblioteca" onClick={open} />);
    await user.click(screen.getByRole("button", { name: "Biblioteca" }));
    expect(open).toHaveBeenCalledTimes(1);
    rerender(<KapiProductCard name="Biblioteca" render={<RouterLink to="/biblioteca" />} />);
    expect(screen.getByRole("link", { name: "Biblioteca" })).toHaveAttribute("href", "/biblioteca");
  });

  it("`hideName` oculta el nombre a la vista sin achicar la acción que cubre la card", async () => {
    const open = vi.fn();
    const { user, container } = renderKapi(
      <KapiProductCard
        name="Portal"
        logo="/logo.svg"
        meta="dev"
        description="Identidad"
        hideName
        onClick={open}
      />
    );
    const action = screen.getByRole("button", { name: "Portal" });
    // The action is what stretches the click over the card: hiding IT (not its text) left it 1px wide.
    expect(action).not.toHaveClass("kapi-sr-only");
    expect(action.querySelector(".kapi-sr-only")).toHaveTextContent("Portal");
    expect(screen.getByText("dev")).toBeInTheDocument();
    expect(screen.getByText("Identidad")).toBeInTheDocument();
    await user.click(action);
    expect(open).toHaveBeenCalledTimes(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin destino no hay acción: el nombre es texto y la card no es clickeable", () => {
    const { container } = renderKapi(<KapiProductCard name="Biblioteca" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector(".kapi-cardaction")).toBeNull();
    expect(screen.getByText("Biblioteca")).toBeInTheDocument();
  });

  it("passthrough en la raíz (la card), con su `data-slot` y el `ref`", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = renderKapi(
      <KapiProductCard
        ref={ref}
        name="Biblioteca"
        href="/b"
        className="mia"
        id="prod"
        data-testid="card"
        classNames={{ name: "nombre" }}
      />
    );
    const root = container.querySelector(".kapi-productcard")!;
    expect(root).toHaveClass("kapi-card", "kapi-panelcard", "mia");
    expect(root).toHaveAttribute("id", "prod");
    expect(root).toHaveAttribute("data-testid", "card");
    expect(root).toHaveAttribute("data-slot", "productCard");
    expect(ref.current).toBe(root);
    expect(screen.getByRole("link", { name: "Biblioteca" })).toHaveClass("nombre");
  });

  it("un `title` que llega desde JS no se cuela a `KapiCard` como cabecera", () => {
    const sueltas = { title: "Título filtrado", footer: "Pie filtrado" } as Record<string, unknown>;
    const { container } = renderKapi(<KapiProductCard name="Biblioteca" href="/b" {...sueltas} />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(container.querySelector(".kapi-card__header, .kapi-card__footer")).toBeNull();
    expect(container).not.toHaveTextContent("Título filtrado");
    expect(container).not.toHaveTextContent("Pie filtrado");
  });

  it('`mediaFit="cover"` hace que el logo llene el área de medios; por defecto se contiene', () => {
    const { container, rerender } = renderKapi(<KapiProductCard name="Biblioteca" logo="/l.png" />);
    const media = () => container.querySelector(".kapi-productcard__media")!;
    const logo = () => container.querySelector(".kapi-productcard__logo")!;
    expect(media()).not.toHaveClass("kapi-productcard__media--cover");
    expect(logo()).not.toHaveClass("kapi-productcard__logo--cover");
    rerender(<KapiProductCard name="Biblioteca" logo="/l.png" mediaFit="cover" />);
    expect(media()).toHaveClass("kapi-productcard__media--cover");
    expect(logo()).toHaveClass("kapi-productcard__logo--cover");
  });

  it("`symbol` dibuja una imagen decorativa dentro del recuadro en lugar del ícono", async () => {
    const { container } = renderKapi(
      <KapiProductCard name="Biblioteca" symbol="/simbolo.svg" icon={<svg data-testid="icono" />} href="/b" />
    );
    const img = container.querySelector<HTMLImageElement>(".kapi-icontile img.kapi-productcard__symbol")!;
    expect(img).toHaveAttribute("src", "/simbolo.svg");
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("data-slot", "productCard-symbol");
    expect(screen.queryByTestId("icono")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `logo` y `symbol`, gana el logo", () => {
    const { container } = renderKapi(<KapiProductCard name="Biblioteca" logo="/l.png" symbol="/s.svg" />);
    expect(container.querySelector(".kapi-productcard__logo")).not.toBeNull();
    expect(container.querySelector(".kapi-productcard__symbol")).toBeNull();
  });

  it("logoOnly: el nombre sigue nombrando la acción pero sólo para lectores; sin meta ni bajada", async () => {
    const { container } = renderKapi(
      <KapiProductCard
        name="Gestión"
        logo="/logo.svg"
        href="/gestion"
        meta="v2"
        description="Trámites internos"
        actions={<button type="button">Docs</button>}
        logoOnly
      />
    );
    const card = container.querySelector(".kapi-productcard")!;
    expect(card).toHaveClass("kapi-productcard--logo-only");
    const link = screen.getByRole("link", { name: "Gestión" });
    expect(link.querySelector(".kapi-sr-only")).toHaveTextContent("Gestión");
    expect(link).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByText("v2")).toBeNull();
    expect(screen.queryByText("Trámites internos")).toBeNull();
    expect(screen.getByRole("button", { name: "Docs" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin logoOnly no cambia: nombre visible, meta y bajada", () => {
    renderKapi(<KapiProductCard name="Gestión" href="/g" meta="v2" description="Trámites" />);
    const link = screen.getByRole("link", { name: "Gestión" });
    expect(link.querySelector(".kapi-sr-only")).toBeNull();
    expect(screen.getByText("v2")).toBeInTheDocument();
    expect(screen.getByText("Trámites")).toBeInTheDocument();
  });
});

describe("KapiProductCardSkeleton", () => {
  it("la misma anatomía en silueta, decorativa", async () => {
    const { container } = renderKapi(<KapiProductCardSkeleton data-testid="s" />);
    const card = screen.getByTestId("s");
    expect(card).toHaveClass("kapi-productcard", "kapi-panelcard");
    expect(card).toHaveAttribute("aria-hidden", "true");
    expect(card.querySelector(".kapi-productcard__media .kapi-sk")).not.toBeNull();
    expect(card.querySelectorAll(".kapi-productcard__body .kapi-sk")).toHaveLength(2);
    expect(await axe(container)).toHaveNoViolations();
  });
});
