import { screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRef, type AnchorHTMLAttributes, type Ref } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCard, KapiCardAction } from "./KapiCard";

const RouterLink = ({
  to,
  ref,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; ref?: Ref<HTMLAnchorElement> }) => (
  <a ref={ref} href={to} {...rest} />
);

describe("KapiCardAction (área de clic estirada)", () => {
  it("con `href` es un enlace real cuyo nombre es su texto, y los otros controles siguen siendo botones", async () => {
    const fav = vi.fn();
    const { container, user } = renderKapi(
      <KapiCard
        title={<KapiCardAction href="/expedientes/412">Expediente 412</KapiCardAction>}
        actions={
          <button type="button" onClick={fav}>
            Favorito
          </button>
        }
      >
        Pedido de equivalencias
      </KapiCard>
    );
    const link = screen.getByRole("link", { name: "Expediente 412" });
    expect(link).toHaveAttribute("href", "/expedientes/412");
    expect(link).toHaveClass("kapi-cardaction");
    // El enlace no envuelve los otros controles (un enlace no puede contener un botón).
    expect(link.querySelector("button")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Favorito" }));
    expect(fav).toHaveBeenCalledTimes(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `onClick` y sin `href` es un `<button type=button>`", async () => {
    const open = vi.fn();
    const { user } = renderKapi(
      <KapiCard>
        <KapiCardAction onClick={open}>Abrir legajo</KapiCardAction>
      </KapiCard>
    );
    const button = screen.getByRole("button", { name: "Abrir legajo" });
    expect(button).toHaveAttribute("type", "button");
    await user.click(button);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("`render` dibuja el `<Link>` del router con las clases, el passthrough y el `ref`", () => {
    const ref = createRef<HTMLElement>();
    renderKapi(
      <KapiCard>
        <KapiCardAction ref={ref} className="mia" data-testid="act" render={<RouterLink to="/alumnos/7" />}>
          Ana Pérez
        </KapiCardAction>
      </KapiCard>
    );
    const link = screen.getByRole("link", { name: "Ana Pérez" });
    expect(link).toHaveAttribute("href", "/alumnos/7");
    expect(link).toHaveClass("kapi-cardaction", "mia");
    expect(link).toHaveAttribute("data-testid", "act");
    expect(ref.current).toBe(link);
  });

  it("`newTab` abre en otra pestaña con `rel` y avisa a los lectores de pantalla", () => {
    renderKapi(
      <KapiCard>
        <KapiCardAction href="https://example.org" newTab>
          Documentación
        </KapiCardAction>
      </KapiCard>
    );
    const link = screen.getByRole("link", { name: "Documentación (se abre en una pestaña nueva)" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("el handler del consumidor corre primero y su `preventDefault` frena el interno", async () => {
    const orden: string[] = [];
    const { user } = renderKapi(
      <KapiCardAction
        onClick={() => orden.push("act")}
        render={
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              orden.push("mio");
            }}
          />
        }
      >
        Ir
      </KapiCardAction>
    );
    await user.click(screen.getByRole("button", { name: "Ir" }));
    expect(orden).toEqual(["mio"]);
  });
});

/* jsdom no aplica CSS: el contrato del área estirada (el `::after` que cubre la card, los demás
   controles por encima y el anillo de foco en la card) se fija leyendo la hoja. La geometría real la
   miran el demo y la regresión visual en Chromium. */
describe("KapiCard.css: contrato del área estirada", () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiCard.css"), "utf8");
  const flat = css.replace(/\s+/g, " ");

  it("el `::after` de la acción cubre la card entera, que es su contenedor posicionado", () => {
    expect(flat).toMatch(/\.kapi-cardaction::after \{[^}]*position: absolute;[^}]*inset: 0;/);
    expect(flat).toMatch(/\.kapi-panelcard:has\(\.kapi-cardaction\) \{[^}]*position: relative;/);
  });

  it("los otros controles quedan por encima del área estirada, con especificidad cero", () => {
    expect(flat).toMatch(/:where\([^{]*\.kapi-panelcard:has\(\.kapi-cardaction\)[^{]*\) \{[^}]*z-index: 1;/);
  });

  it("el foco visible de la acción pinta el anillo en la card (focus-within de la acción principal)", () => {
    expect(flat).toMatch(/\.kapi-panelcard:has\(\.kapi-cardaction:focus-visible\) \{[^}]*outline: 2px solid/);
  });

  it("una card con acción estirada responde al hover con la elevación en token", () => {
    expect(flat).toMatch(
      /\.kapi-panelcard:has\(\.kapi-cardaction\):hover:not\(:active\)[^{]*\{[^}]*var\(--kapi-shadow-card-hover\)/
    );
  });
});
