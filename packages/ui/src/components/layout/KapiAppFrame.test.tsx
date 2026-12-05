import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SHELL_MOBILE_QUERY } from "../../hooks/useMediaQuery";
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

  it("con panelWidth en modo fijo, el panel le pasa ese ancho a la columna interior del slot", () => {
    const { container, rerender } = render(
      <KapiAppFrame layout="fixed" panelWidth={240} header={<span>x</span>}>
        y
      </KapiAppFrame>
    );
    const raiz = () => container.querySelector<HTMLElement>(".kapi-frame");
    expect(raiz()?.className).toContain("kapi-frame--panel-ancho");
    rerender(
      <KapiAppFrame layout="fixed" header={<span>x</span>}>
        y
      </KapiAppFrame>
    );
    expect(raiz()?.className).not.toContain("kapi-frame--panel-ancho");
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

/*
 * EN CELULAR EL PANEL NO RESERVA SU ANCHO. Medido en Chromium sobre un portal real a 390×844: con
 * `layout="fixed"` y `panelWidth={240}`, el panel estaba fuera de pantalla (drawer, x=-240) pero el
 * `<main>` seguía corrido 240px por `padding-inline-start`. La variable viaja en línea, así que
 * el host no la puede pisar en un `@media`: lo tiene que resolver el marco.
 *
 * jsdom no aplica CSS, así que esto mira la HOJA; la geometría real la mide en Chromium
 * `visual/mobile.spec.ts` sobre `estructura/marco-app`.
 */
describe("KapiAppFrame · CSS del modo fijo según el ancho", () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiAppFrame.css"), "utf8");
  const CONTENIDO = ".kapi .kapi-frame--fijo > .kapi-frame__body > .kapi-frame__content";
  const CABECERA = ".kapi .kapi-frame--fijo > .kapi-frame__header";

  /** Cuerpo del bloque `{…}` que abre en `desde` (llaves balanceadas). */
  const bloque = (texto: string, desde: number): string => {
    const abre = texto.indexOf("{", desde);
    let nivel = 0;
    for (let i = abre; i < texto.length; i++) {
      if (texto[i] === "{") nivel++;
      else if (texto[i] === "}" && --nivel === 0) return texto.slice(abre + 1, i);
    }
    throw new Error("bloque sin cerrar");
  };
  const regla = (texto: string, selector: string): string => {
    const i = texto.indexOf(`${selector} {`);
    expect(i, `falta la regla ${selector}`).toBeGreaterThanOrEqual(0);
    return bloque(texto, i);
  };
  const movil = (): string => {
    const i = css.indexOf(`@media ${SHELL_MOBILE_QUERY}`);
    expect(
      i,
      `falta el bloque @media ${SHELL_MOBILE_QUERY} (el breakpoint del shell)`
    ).toBeGreaterThanOrEqual(0);
    return bloque(css, i);
  };

  it("en escritorio el contenido y la cabecera se corren el ancho del panel acoplado", () => {
    const fuera = css.replace(`@media ${SHELL_MOBILE_QUERY}`, "@media --movil");
    expect(regla(fuera, CONTENIDO)).toMatch(/padding-inline-start:[^;]*var\(--kapi-frame-panel/);
    expect(regla(fuera, CABECERA)).toMatch(/inset-inline-start:\s*var\(--kapi-frame-panel/);
  });

  it("en celular el contenido arranca en su relleno, sin el ancho del panel", () => {
    const contenido = regla(movil(), CONTENIDO);
    expect(contenido).toMatch(/padding-inline-start:/);
    expect(contenido).not.toContain("--kapi-frame-panel");
  });

  it("en celular la cabecera va de borde a borde, sin el hueco del panel", () => {
    expect(regla(movil(), CABECERA)).toMatch(/inset-inline-start:\s*0/);
  });
});

describe("KapiAppFrame · alto del marco", () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiAppFrame.css"), "utf8");
  const regla = (selector: string): string => {
    const i = css.indexOf(`${selector} {`);
    expect(i, `falta la regla ${selector}`).toBeGreaterThanOrEqual(0);
    return css.slice(css.indexOf("{", i) + 1, css.indexOf("}", i));
  };

  it("en flujo la raíz MIDE la ventana: con un mínimo crecería con el contenido y scrollearía el documento", () => {
    const raiz = regla(".kapi .kapi-frame");
    expect(raiz).toMatch(/(^|[\s;])height:\s*100dvh/);
    expect(raiz).not.toMatch(/min-height:\s*100dvh/);
  });

  it("en flujo dentro de una caja de alto fijo, el marco se queda en la caja", () => {
    expect(regla(".kapi .kapi-frame")).toMatch(/max-height:\s*100%/);
  });

  it("en modo fijo la raíz vuelve a crecer con el contenido, porque ahí scrollea el documento", () => {
    const fija = regla(".kapi .kapi-frame--fijo");
    expect(fija).toMatch(/min-height:\s*100dvh/);
    expect(fija).toMatch(/(^|[\s;])height:\s*auto/);
    expect(fija).toMatch(/max-height:\s*none/);
  });

  /* `KapiRoot fullscreen` (y `KapiShell`) dibuja una raíz `.kapi` de `100dvh` con `overflow: hidden`.
     El modo fijo necesita que scrollee el DOCUMENTO, así que con esa raíz alrededor el contenido
     largo quedaba recortado: ni rueda ni End llegaban al final. Medido en un portal real. */
  it("en modo fijo la raíz `.kapi` que lo contiene deja de medir la ventana y de recortar", () => {
    // Sólo el marco hijo directo: uno anidado en una página de `KapiShell` no es el layout de la raíz.
    expect(css).not.toContain(".kapi:not(.kapi--embed):has(.kapi-frame--fijo)");
    const raiz = regla(".kapi:not(.kapi--embed):has(> .kapi-frame--fijo)");
    expect(raiz).toMatch(/(^|[\s;])height:\s*auto/);
    expect(raiz).toMatch(/min-height:\s*100dvh/);
    expect(raiz).toMatch(/overflow:\s*visible/);
  });
});

/* El ancho del contenido viaja como variable para que una banda (`KapiPageHeader variant="hero"
   bleed`) metida en una columna centrada pueda ir de borde a borde del contenido. jsdom no hace
   layout: se le da un `clientWidth` a mano. */
describe("KapiAppFrame · ancho del contenido", () => {
  it("publica el ancho del contenido en `--kapi-frame-content-w`", () => {
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList.contains("kapi-frame__content") ? 1200 : 0;
      }
    });
    try {
      render(<KapiAppFrame>contenido</KapiAppFrame>);
      const main = screen.getByRole("main");
      expect(main.style.getPropertyValue("--kapi-frame-content-w")).toBe("1200px");
    } finally {
      if (original) Object.defineProperty(HTMLElement.prototype, "clientWidth", original);
    }
  });

  it('surface="inset" marks the root, keeps flat by default and is ignored in layout="fixed"', () => {
    const { container, rerender } = render(
      <KapiAppFrame header="h" panel={<nav>p</nav>}>
        c
      </KapiAppFrame>
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).not.toHaveClass("kapi-frame--inset");
    rerender(
      <KapiAppFrame header="h" panel={<nav>p</nav>} surface="inset">
        c
      </KapiAppFrame>
    );
    expect(root).toHaveClass("kapi-frame--inset");
    rerender(
      <KapiAppFrame header="h" panel={<nav>p</nav>} surface="inset" layout="fixed">
        c
      </KapiAppFrame>
    );
    expect(root).not.toHaveClass("kapi-frame--inset");
  });

  it('surface="inset" changes no colour: the frame keeps the card and the content the page background', () => {
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiAppFrame.css"), "utf8");
    const inset = css.slice(css.indexOf('`surface="inset"`'));
    expect(inset).toMatch(/\.kapi-frame--inset \{\s*background: var\(--kapi-card\);/);
    expect(inset).toMatch(/background: var\(--kapi-bg\);/);
    expect(inset).not.toMatch(/color-mix|#[0-9a-f]{3,8}\b/i);
  });
});
