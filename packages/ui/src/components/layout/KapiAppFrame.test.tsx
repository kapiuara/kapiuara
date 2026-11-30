import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KapiAppFrame } from "./KapiAppFrame";

describe("KapiAppFrame", () => {
  it("dibuja cabecera, panel y contenido en ese orden del DOM", () => {
    const { container } = render(
      <KapiAppFrame header={<span>cabecera</span>} panel={<nav>panel</nav>}>
        <p>contenido</p>
      </KapiAppFrame>
    );
    const raiz = container.querySelector(".kapi-frame");
    const partes = [...(raiz?.querySelectorAll("header, nav, main") ?? [])].map((e) =>
      e.tagName.toLowerCase()
    );
    // El orden del DOM es el orden de lectura y el de tabulación: la cabecera primero, después
    // la navegación y al final el contenido. Un CSS que los reordene visualmente no lo cambia.
    expect(partes).toEqual(["header", "nav", "main"]);
  });

  it("sin `header` NO dibuja el elemento, porque un `<header>` vacío deja una franja", () => {
    const { container } = render(<KapiAppFrame>x</KapiAppFrame>);
    expect(container.querySelector("header")).toBeNull();
    expect(container.querySelector(".kapi-frame--sin-cabecera")).not.toBeNull();
  });

  it("el alto de la cabecera y el relleno viajan como variables, no como estilos sueltos", () => {
    const { container } = render(
      <KapiAppFrame header={<span>x</span>} headerHeight={52} contentPadding="2rem">
        y
      </KapiAppFrame>
    );
    const raiz = container.querySelector<HTMLElement>(".kapi-frame");
    // Un número son px; un string viaja tal cual, con su unidad.
    expect(raiz?.style.getPropertyValue("--kapi-frame-header")).toBe("52px");
    expect(raiz?.style.getPropertyValue("--kapi-frame-pad")).toBe("2rem");
  });

  it("sin medidas no escribe las variables, así manda el valor por defecto del CSS", () => {
    const { container } = render(<KapiAppFrame header={<span>x</span>}>y</KapiAppFrame>);
    const raiz = container.querySelector<HTMLElement>(".kapi-frame");
    expect(raiz?.style.getPropertyValue("--kapi-frame-header")).toBe("");
    expect(raiz?.style.getPropertyValue("--kapi-frame-pad")).toBe("");
  });

  it("el `style` del consumidor gana sobre las variables del marco", () => {
    const { container } = render(
      <KapiAppFrame headerHeight={52} style={{ background: "red" }} header={<span>x</span>}>
        y
      </KapiAppFrame>
    );
    const raiz = container.querySelector<HTMLElement>(".kapi-frame");
    expect(raiz?.style.background).toBe("red");
    expect(raiz?.style.getPropertyValue("--kapi-frame-header")).toBe("52px");
  });

  it("nombra el `<main>` cuando se lo piden: con dos regiones de scroll hace falta", () => {
    render(<KapiAppFrame contentLabel="Contenido">x</KapiAppFrame>);
    expect(screen.getByRole("main", { name: "Contenido" })).toBeInTheDocument();
  });

  it("sin etiqueta no escribe un `aria-label` vacío", () => {
    const { container } = render(<KapiAppFrame>x</KapiAppFrame>);
    expect(container.querySelector("main")?.hasAttribute("aria-label")).toBe(false);
  });

  it("por defecto el contenido es `<main>`: el caso normal es que el marco SEA la página", () => {
    const { container } = render(<KapiAppFrame>x</KapiAppFrame>);
    expect(container.querySelector("main")).not.toBeNull();
  });

  it("`contentAs` lo cambia, porque un `<main>` no puede ir dentro de otro landmark", () => {
    // Con el marco embebido en una página que ya tiene su `<main>`, dos contenidos principales
    // dejan al lector sin ninguno. Lo caza `axe` con `landmark-main-is-top-level`.
    const { container } = render(
      <KapiAppFrame contentAs="section" contentLabel="Panel">
        x
      </KapiAppFrame>
    );
    expect(container.querySelector("main")).toBeNull();
    expect(container.querySelector("section")?.getAttribute("aria-label")).toBe("Panel");
  });

  it('`layout="fixed"` marca la raíz, que es lo que cambia el modelo entero', () => {
    const { container } = render(
      <KapiAppFrame layout="fixed" panelWidth={240} headerHeight={64} header={<span>x</span>}>
        y
      </KapiAppFrame>
    );
    const raiz = container.querySelector<HTMLElement>(".kapi-frame");
    expect(raiz?.className).toContain("kapi-frame--fijo");
    // El ancho del panel SÓLO viaja en este modo: un elemento fijo no empuja a nadie, así que
    // el marco tiene que saberlo para correr el contenido con relleno.
    expect(raiz?.style.getPropertyValue("--kapi-frame-panel")).toBe("240px");
  });

  it("en flujo no marca nada, que es el default", () => {
    const { container } = render(<KapiAppFrame>x</KapiAppFrame>);
    expect(container.querySelector(".kapi-frame")?.className).not.toContain("kapi-frame--fijo");
  });

  it("`before` va PRIMERO en el DOM, antes de la cabecera", () => {
    // Es lo que necesita un enlace de «saltar al contenido»: ser el primer foco de la página.
    // Si queda después de la cabecera ya hay que tabular por media app para llegar.
    const { container } = render(
      <KapiAppFrame before={<a href="#c">Saltar</a>} header={<button type="button">b</button>}>
        x
      </KapiAppFrame>
    );
    expect(container.querySelector("a, button")?.textContent).toBe("Saltar");
  });

  it("`contentId` va al contenido, no a la raíz: es lo que apunta el enlace de salto", () => {
    const { container } = render(
      <KapiAppFrame contentId="contenido" id="marco">
        x
      </KapiAppFrame>
    );
    expect(container.querySelector("main")?.id).toBe("contenido");
    expect(container.querySelector(".kapi-frame")?.id).toBe("marco");
  });

  it("acepta los dos paneles y los pone de cada lado del contenido", () => {
    const { container } = render(
      <KapiAppFrame panel={<nav>izq</nav>} panelRight={<aside>der</aside>}>
        x
      </KapiAppFrame>
    );
    const hijos = [...(container.querySelector(".kapi-frame__body")?.children ?? [])].map((e) =>
      e.tagName.toLowerCase()
    );
    expect(hijos).toEqual(["nav", "main", "aside"]);
  });

  it("las clases del consumidor se suman a las propias, no las reemplazan", () => {
    const { container } = render(
      <KapiAppFrame
        className="mi-marco"
        classNames={{ content: "mi-contenido", header: "mi-cabecera" }}
        header={<span>x</span>}
      >
        y
      </KapiAppFrame>
    );
    expect(container.querySelector(".kapi-frame")?.className).toContain("mi-marco");
    expect(container.querySelector("main")?.className).toContain("kapi-frame__content");
    expect(container.querySelector("main")?.className).toContain("mi-contenido");
    expect(container.querySelector("header")?.className).toContain("mi-cabecera");
  });
});
