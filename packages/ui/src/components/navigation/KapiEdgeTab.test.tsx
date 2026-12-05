import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";

import { KapiEdgeTab } from "./KapiEdgeTab";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";

const tab = (): HTMLElement => screen.getByRole("button");

describe("KapiEdgeTab", () => {
  it("es un botón con el texto como nombre accesible", async () => {
    const { container } = renderKapi(<KapiEdgeTab label="Índice" />);
    expect(tab()).toHaveAccessibleName("Índice");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("se pega al lado que corresponde y publica su offset", () => {
    renderKapi(<KapiEdgeTab label="Índice" offset={120} />);
    expect(tab()).toHaveAttribute("data-side", "start");
    expect(tab().style.getPropertyValue("--kapi-edgetab-offset")).toBe("120px");
  });

  it("el lado viaja lógico al DOM: lo da vuelta el CSS, no el JS", () => {
    // Fija la decisión: `data-side` guarda `start`/`end` y las reglas usan `inset-inline-*`, así
    // que en RTL se invierte sin que el componente calcule nada. Si alguien resolviera el lado en
    // JS, acá aparecería `left`/`right` y el CSS lógico lo daría vuelta una segunda vez.
    renderKapi(<KapiEdgeTab label="Índice" side="end" />);
    expect(tab()).toHaveAttribute("data-side", "end");
  });

  it("el ícono queda fuera del árbol de accesibilidad para no duplicar el texto", () => {
    renderKapi(<KapiEdgeTab label="Índice" icon={<svg />} />);
    expect(tab().querySelector(".kapi-edgetab__ico")).toHaveAttribute("aria-hidden", "true");
    expect(tab()).toHaveAccessibleName("Índice");
  });

  it("responde al click y a la tecla, porque es un button nativo", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(<KapiEdgeTab label="Índice" onClick={onClick} />);
    await user.click(tab());
    tab().focus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  /*
   * Fija la decisión de que el marcador NO se asoma al apuntarlo (el motivo está en la cabecera de
   * `KapiEdgeTab.css`). Lee el CSS DESDE DISCO, y eso no es un rodeo: jsdom no aplica CSS, así que
   * un `expect(tab().style.transform).toBe("")` —que es lo que había acá— no prueba nada. Lee el
   * estilo INLINE, que este componente nunca escribe, así que pasaría en verde incluso con un
   * `transform: translateX(8px)` declarado en la regla `:hover`. Un test cuyo nombre promete un
   * invariante y cuya aserción no puede fallar es peor que no tenerlo: ocupa el lugar del que sí
   * serviría. Lo detectaron dos lentes de revisión por separado.
   *
   * `styles/motionLifts.test.ts` cubre `transform`, y sólo eso. Acá se miran también las otras
   * formas de desplazar un elemento posicionado, que en este componente son las que importan
   * porque el lado y el centrado salen de `inset-inline-*` y `translate`.
   */
  it("ninguna regla de hover o foco declara algo que lo desplace", () => {
    const css = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "KapiEdgeTab.css"),
      "utf8"
    ).replace(/\/\*[\s\S]*?\*\//g, "");

    // `left`/`right` entran aunque `styles/rtlCss.test.ts` ya las prohíba: un gate que delega en
    // otro deja de valer el día que el otro gana una excepción, y acá cuesta una alternativa más.
    const MUEVE =
      /(?:^|[;{\s])(transform|translate|top|bottom|left|right|inset|inset-block[\w-]*|inset-inline[\w-]*|margin[\w-]*)\s*:/;

    const reglas = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map(([, selector = "", cuerpo = ""]) => ({
        selector: selector.replace(/\s+/g, " ").trim(),
        cuerpo
      }))
      .filter(({ selector }) => /:hover|:focus-visible/.test(selector));

    // Si el selector cambia de forma, el filtro de arriba se queda en cero y el test pasaría en
    // verde sin mirar nada: es el mismo modo de falla que vino a arreglar. Son DOS reglas y tienen
    // que estar las dos: el `:hover` vive dentro de `@media (hover: hover)` (pauta 11) y el
    // `:focus-visible` afuera. Verificado mutando: con un `transform` dentro del `@media`, falla.
    expect(reglas.map(({ selector }) => selector).sort()).toEqual([
      ".kapi .kapi-edgetab:focus-visible",
      ".kapi .kapi-edgetab:hover"
    ]);

    const culpables = reglas
      .filter(({ cuerpo }) => MUEVE.test(cuerpo))
      .map(({ selector, cuerpo }) => `${selector} → ${MUEVE.exec(cuerpo)?.[1]}`);
    expect(culpables, "el hover sólo puede cambiar la sombra, no la posición").toEqual([]);
  });

  /*
   * El anillo de foco NO lo dibuja este componente: sale del respaldo de `kapi.css`
   * (`:where(button, …):focus-visible`), que aporta especificidad CERO justamente para que la regla
   * de cualquier componente le gane. O sea que alcanza con declarar `outline` acá para apagarlo sin
   * querer, y la sombra que sí se declara no lo reemplaza: una sombra difusa no cumple la pauta 102
   * (perímetro de 2px, 3:1 de contraste). La revisión lo marcó como no probado, y tenía razón.
   */
  it("el hover vive dentro de @media (hover: hover) y el foco queda afuera", () => {
    // El test de arriba fija que existan las DOS reglas, pero no dónde. La regex de reglas no
    // entiende anidado, así que el `:hover` aparece igual esté dentro o fuera del `@media`: sin
    // esto, sacar la guarda de puntero (pauta 11) no pondría nada en rojo.
    const css = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "KapiEdgeTab.css"),
      "utf8"
    ).replace(/\/\*[\s\S]*?\*\//g, "");

    const inicio = css.indexOf("@media (hover: hover)");
    expect(inicio, "desapareció la guarda de puntero de la pauta 11").toBeGreaterThan(-1);

    // Recorta el bloque contando llaves.
    const abre = css.indexOf("{", inicio);
    let prof = 0;
    let fin = abre;
    for (; fin < css.length; fin++) {
      if (css[fin] === "{") prof += 1;
      else if (css[fin] === "}") {
        prof -= 1;
        if (prof === 0) break;
      }
    }
    const dentro = css.slice(abre + 1, fin);

    expect(dentro, "el :hover tiene que estar DENTRO de la guarda").toMatch(/\.kapi-edgetab:hover/);
    expect(dentro, "el :focus-visible NO: en táctil existe con un teclado externo").not.toMatch(
      /:focus-visible/
    );
  });

  it("no pisa el anillo de foco del respaldo de la librería", () => {
    const css = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "KapiEdgeTab.css"),
      "utf8"
    ).replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/outline/);
  });

  it("pasa className, style e id sin pisar lo propio", () => {
    renderKapi(<KapiEdgeTab label="Índice" id="ir-al-indice" className="mio" style={{ zIndex: 9 }} />);
    expect(tab()).toHaveAttribute("id", "ir-al-indice");
    expect(tab()).toHaveClass("kapi-edgetab", "mio");
    expect(tab().style.zIndex).toBe("9");
    expect(tab().style.getPropertyValue("--kapi-edgetab-offset")).toBe("50%");
  });
});
