import { fireEvent, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiAppFrame } from "../layout/KapiAppFrame";
import { KapiSkipLink } from "./KapiSkipLink";

describe("KapiSkipLink (DOM)", () => {
  it("es un enlace «Saltar al contenido» que apunta al id pedido", async () => {
    const { container } = renderKapi(
      <>
        <KapiSkipLink target="contenido" />
        <main id="contenido">Hola</main>
      </>
    );
    const link = screen.getByRole("link", { name: "Saltar al contenido" });
    expect(link).toHaveAttribute("href", "#contenido");
    expect(link).toHaveClass("kapi-skiplink");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("al activarlo mueve el foco al destino y le pone tabindex=-1 si no era enfocable", () => {
    renderKapi(
      <>
        <KapiSkipLink target="contenido" />
        <section id="contenido">Hola</section>
      </>
    );
    const target = document.getElementById("contenido")!;
    fireEvent.click(screen.getByRole("link"));
    expect(target).toHaveAttribute("tabindex", "-1");
    expect(target).toHaveFocus();
  });

  it("no pisa un tabindex que el destino ya tenía", () => {
    renderKapi(
      <>
        <KapiSkipLink target="contenido" />
        <section id="contenido" tabIndex={0}>
          Hola
        </section>
      </>
    );
    fireEvent.click(screen.getByRole("link"));
    expect(document.getElementById("contenido")).toHaveAttribute("tabindex", "0");
  });

  it("sin `target` salta al <main> (el que dibuja KapiAppFrame)", () => {
    renderKapi(
      <KapiAppFrame before={<KapiSkipLink />} header={<span>Cabecera</span>}>
        <p>Contenido</p>
      </KapiAppFrame>
    );
    fireEvent.click(screen.getByRole("link", { name: "Saltar al contenido" }));
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("evita la navegación por hash (no ensucia la URL del router)", () => {
    renderKapi(
      <>
        <KapiSkipLink target="contenido" />
        <main id="contenido">Hola</main>
      </>
    );
    const notPrevented = fireEvent.click(screen.getByRole("link"));
    expect(notPrevented).toBe(false);
  });

  it("sin destino en el documento deja actuar al enlace (no rompe)", () => {
    renderKapi(<KapiSkipLink target="no-existe" />);
    expect(fireEvent.click(screen.getByRole("link"))).toBe(true);
  });

  it("el onClick del consumidor va primero; si hace preventDefault no mueve el foco", () => {
    const onClick = vi.fn((e: React.MouseEvent) => e.preventDefault());
    renderKapi(
      <>
        <KapiSkipLink target="contenido" onClick={onClick} />
        <section id="contenido">Hola</section>
      </>
    );
    fireEvent.click(screen.getByRole("link"));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(document.getElementById("contenido")).not.toHaveFocus();
    expect(document.getElementById("contenido")).not.toHaveAttribute("tabindex");
  });

  it("texto por locale y por prop (la prop gana)", () => {
    const { rerender } = renderKapi(
      <KapiLocaleProvider labels={{ skipLink: { label: "Skip to content" } }}>
        <KapiSkipLink />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("link", { name: "Skip to content" })).toBeInTheDocument();
    rerender(
      <KapiLocaleProvider labels={{ skipLink: { label: "Skip to content" } }}>
        <KapiSkipLink labels={{ label: "Ir al formulario" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("link", { name: "Ir al formulario" })).toBeInTheDocument();
  });

  it("passthrough: ref, className e id al <a>", () => {
    const ref = createRef<HTMLAnchorElement>();
    renderKapi(<KapiSkipLink ref={ref} className="mio" id="saltar" />);
    const link = screen.getByRole("link");
    expect(ref.current).toBe(link);
    expect(link).toHaveClass("kapi-skiplink", "mio");
    expect(link).toHaveAttribute("id", "saltar");
  });
});
