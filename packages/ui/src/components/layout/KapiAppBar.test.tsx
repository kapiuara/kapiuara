import { screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiNav } from "../navigation/KapiNav";
import { KapiAppBar } from "./KapiAppBar";
import { KapiAppFrame } from "./KapiAppFrame";

const NAV = [
  { id: "inicio", label: "Inicio", href: "#inicio" },
  { id: "apps", label: "Aplicaciones", href: "#apps" }
];

describe("KapiAppBar", () => {
  it("ordena las zonas: inicio, marca, navegación y, a la derecha, herramientas y cuenta", () => {
    renderKapi(
      <KapiAppBar
        leading={<button type="button">Abrir panel</button>}
        brand={<span>LOGO</span>}
        title="Mi producto"
        nav={<KapiNav aria-label="Secciones" items={NAV} activeId="inicio" />}
        actions={<button type="button">Ayuda</button>}
        account={<button type="button">Cuenta</button>}
      />
    );
    const bar = document.querySelector<HTMLElement>('[data-slot="appBar"]')!;
    const zones = [...bar.querySelectorAll<HTMLElement>("[data-slot^='appBar-']")].map((el) =>
      el.getAttribute("data-slot")
    );
    expect(zones).toEqual([
      "appBar-inner",
      "appBar-leading",
      "appBar-brand",
      "appBar-title",
      "appBar-nav",
      "appBar-end",
      "appBar-actions",
      "appBar-account"
    ]);
    expect(screen.getByText("Mi producto")).toHaveClass("kapi-appbar__title");
  });

  it("sin una zona no dibuja su contenedor", () => {
    renderKapi(<KapiAppBar title="Solo título" />);
    expect(document.querySelector(".kapi-appbar__nav")).toBeNull();
    expect(document.querySelector(".kapi-appbar__leading")).toBeNull();
    expect(document.querySelector(".kapi-appbar__actions")).toBeNull();
    expect(document.querySelector(".kapi-appbar__account")).toBeNull();
  });

  it("la navegación adentro de la barra toma su alto y pierde la línea propia (clase de la barra, no de la app)", () => {
    renderKapi(
      <>
        <KapiAppBar title="P" nav={<KapiNav aria-label="En la barra" items={NAV} activeId="inicio" />} />
        <KapiNav aria-label="Suelta" items={NAV} />
      </>
    );
    expect(screen.getByRole("navigation", { name: "En la barra" })).toHaveClass("kapi-nav--in-bar");
    expect(screen.getByRole("navigation", { name: "Suelta" })).not.toHaveClass("kapi-nav--in-bar");
  });

  it("una navegación vertical adentro de la barra no se marca (no tiene borde de abajo donde apoyarse)", () => {
    renderKapi(
      <KapiAppBar title="P" nav={<KapiNav aria-label="Vertical" orientation="vertical" items={NAV} />} />
    );
    expect(screen.getByRole("navigation", { name: "Vertical" })).not.toHaveClass("kapi-nav--in-bar");
  });

  it("compact: auto por defecto; true y false lo fuerzan", () => {
    const { rerender } = renderKapi(<KapiAppBar title="P" />);
    const bar = () => document.querySelector(".kapi-appbar")!;
    expect(bar()).toHaveAttribute("data-compact", "auto");
    rerender(<KapiAppBar title="P" compact />);
    expect(bar()).toHaveAttribute("data-compact", "always");
    rerender(<KapiAppBar title="P" compact={false} />);
    expect(bar()).toHaveAttribute("data-compact", "never");
  });

  it("maxWidth centra el contenido al ancho de la columna (número = px, string con unidad)", () => {
    const { rerender } = renderKapi(<KapiAppBar title="P" maxWidth={1180} />);
    const bar = () => document.querySelector<HTMLElement>(".kapi-appbar")!;
    expect(bar().style.getPropertyValue("--kapi-appbar-max")).toBe("1180px");
    rerender(<KapiAppBar title="P" maxWidth="72rem" />);
    expect(bar().style.getPropertyValue("--kapi-appbar-max")).toBe("72rem");
    rerender(<KapiAppBar title="P" />);
    expect(bar().style.getPropertyValue("--kapi-appbar-max")).toBe("");
  });

  it("brandHref hace de la marca y el título un enlace al inicio", () => {
    renderKapi(<KapiAppBar brand={<span aria-hidden="true">◆</span>} title="Mi producto" brandHref="/" />);
    const link = screen.getByRole("link", { name: "Mi producto" });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveClass("kapi-appbar__brand");
  });

  it("brandRender dibuja la marca con el enlace del router", () => {
    renderKapi(<KapiAppBar title="Mi producto" brandRender={<a href="#/inicio" data-router="si" />} />);
    const link = screen.getByRole("link", { name: "Mi producto" });
    expect(link).toHaveAttribute("data-router", "si");
    expect(link).toHaveClass("kapi-appbar__brand");
  });

  it('es un <div> por defecto (vive en el <header> del marco) y `as="header"` lo vuelve el landmark', () => {
    const { rerender } = renderKapi(<KapiAppBar title="P" />);
    expect(screen.queryByRole("banner")).toBeNull();
    rerender(<KapiAppBar as="header" title="P" />);
    expect(screen.getByRole("banner")).toHaveClass("kapi-appbar");
  });

  it("passthrough: className, id, style, atributos nativos y ref a la raíz", () => {
    const ref = createRef<HTMLElement>();
    renderKapi(
      <KapiAppBar
        ref={ref}
        title="P"
        id="barra"
        className="mia"
        style={{ color: "red" }}
        data-test="x"
        classNames={{ title: "titulo-mio" }}
      />
    );
    const bar = document.getElementById("barra")!;
    expect(ref.current).toBe(bar);
    expect(bar).toHaveClass("kapi-appbar", "mia");
    expect(bar).toHaveAttribute("data-test", "x");
    expect(bar.style.color).toBe("red");
    expect(screen.getByText("P")).toHaveClass("titulo-mio");
  });

  it("dentro de KapiAppFrame no tiene violaciones de axe", async () => {
    const { container } = renderKapi(
      <KapiAppFrame
        header={
          <KapiAppBar
            brand={<span aria-hidden="true">◆</span>}
            title="Mi producto"
            brandHref="/"
            nav={<KapiNav aria-label="Secciones" items={NAV} activeId="inicio" />}
            actions={<button type="button">Ayuda</button>}
          />
        }
      >
        <p>Contenido</p>
      </KapiAppFrame>
    );
    const banner = screen.getByRole("banner");
    expect(within(banner).getByRole("navigation", { name: "Secciones" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
