import { createElement } from "react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { KapiPanelLabel, KapiPanelList } from "../components/layout/KapiPanelParts";
import { KapiContextSections } from "../components/navigation/KapiContextPanel";
import { renderKapi } from "../test/renderKapi";

/*
 * Cuatro huecos que una app real (un sistema de gestión sobre `KapiAppFrame`) tapaba con CSS propio.
 * Todo es layout y jsdom no aplica estilos, así que la regla se mira en la fuente; el efecto se midió
 * en Chrome. La parte DOM (qué clase lleva el título) se monta.
 *
 * 1. El título de un grupo del panel empezaba en x=106 y el texto de los ítems en x=118: el ítem tiene
 *    relleno lateral (`.kapi-ctxitem`) y el título no tenía ninguno.
 * 2. En el celular el cuerpo del marco seguía en fila: el riel (que se vuelve barra inferior con
 *    `order: 99; width: 100%`) quedaba al costado del contenido, que se achicaba a 32px.
 * 3. El contenido del marco era un bloque, así que `KapiStack fill` no tenía de quién tomar el alto;
 *    y el flotante de reabrir no se apoyaba sobre la barra del riel dentro del marco.
 * 4. `KapiTable card` dentro de una `KapiCard` dibujaba una tarjeta dentro de otra.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const leer = (...ruta: string[]) =>
  readFileSync(join(AQUI, "..", ...ruta), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Contenido de todos los bloques `@media (max-width: 768px)`, por conteo de llaves. */
const bloqueCelular = (css: string): string => {
  const partes: string[] = [];
  const marca = "@media (max-width: 768px)";
  let desde = css.indexOf(marca);
  while (desde !== -1) {
    const abre = css.indexOf("{", desde);
    let nivel = 0;
    let i = abre;
    for (; i < css.length; i++) {
      if (css[i] === "{") nivel++;
      else if (css[i] === "}" && --nivel === 0) break;
    }
    partes.push(css.slice(abre + 1, i));
    desde = css.indexOf(marca, i);
  }
  return partes.join("\n");
};

/** Cuerpo de la regla más interna cuyo selector, sin espacios de sobra, es exactamente `selector`. */
const cuerpo = (css: string, selector: string): string | undefined => {
  for (const [, sel, body] of css.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    const lista = (sel ?? "")
      .split(/,(?![^(]*\))/)
      .map((s) => s.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    if (lista.includes(selector)) return (body ?? "").replace(/\s+/g, " ");
  }
  return undefined;
};

const valor = (body: string | undefined, prop: string): string | undefined =>
  body?.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+);`))?.[1]?.trim();

/** Lo que el marco escribe FUERA de sus `@media`: las reglas de todos los anchos. */
const sinMedia = (css: string): string => {
  let out = "";
  let i = 0;
  while (i < css.length) {
    const at = css.indexOf("@media", i);
    if (at === -1) return out + css.slice(i);
    out += css.slice(i, at);
    let nivel = 0;
    let j = css.indexOf("{", at);
    for (; j < css.length; j++) {
      if (css[j] === "{") nivel++;
      else if (css[j] === "}" && --nivel === 0) break;
    }
    i = j + 1;
  }
  return out;
};

describe("1. el título de un grupo del panel se alinea con el texto de los ítems", () => {
  const relleno = valor(cuerpo(leer("styles/kapi.css"), ".kapi-ctxitem"), "padding")?.split(/\s+/)[1];

  it("la hoja del panel le da al título el mismo relleno lateral que al ítem", () => {
    expect(relleno).toBe("var(--kapi-space-6)");
    expect(
      valor(cuerpo(leer("components/navigation/navigation.css"), ".kapi-ctxlabel"), "padding-inline")
    ).toBe(relleno);
  });

  it("no toca `.kapi-ct` en general: lo usan otras piezas fuera del panel (KapiStat)", () => {
    const base = cuerpo(leer("styles/kapi.css"), ".kapi-ct");
    expect(valor(base, "padding")).toBeUndefined();
    expect(valor(base, "padding-inline")).toBeUndefined();
  });

  it("KapiPanelLabel y las etiquetas de KapiContextSections llevan la clase del panel", () => {
    const { container } = renderKapi(
      createElement(
        "div",
        null,
        createElement(KapiPanelLabel, null, "Suelta"),
        createElement(KapiPanelList, null, createElement(KapiPanelLabel, null, "En la lista")),
        createElement(KapiContextSections, {
          sections: [{ id: "a", label: "Sección", items: [{ id: "x", label: "Ítem" }] }]
        })
      )
    );
    const titulos = [...container.querySelectorAll(".kapi-ct")].map((el) => [
      el.textContent,
      el.classList.contains("kapi-ctxlabel")
    ]);
    expect(titulos).toEqual([
      ["Suelta", true],
      ["En la lista", true],
      ["Sección", true]
    ]);
  });

  it("en modo mini el título sigue oculto", () => {
    expect(
      valor(cuerpo(leer("components/navigation/navigation.css"), ".kapi-navmini .kapi-ct"), "display")
    ).toBe("none");
  });
});

describe("2 y 3. KapiAppFrame: cuerpo en columna en el celular y contenido como columna flex", () => {
  const css = leer("components/layout/KapiAppFrame.css");

  it("en el celular el cuerpo pasa a columna (el riel cae abajo como barra)", () => {
    expect(valor(cuerpo(bloqueCelular(css), ".kapi .kapi-frame__body"), "flex-direction")).toBe("column");
  });

  it("en escritorio el cuerpo sigue en fila", () => {
    expect(valor(cuerpo(sinMedia(css), ".kapi .kapi-frame__body"), "flex-direction")).toBeUndefined();
  });

  const LLENA = ".kapi .kapi-frame__content:has(> .kapi-stackx--fill, > .kapi-table-shell--fill)";

  it("sin un hijo que pida llenar, el contenido sigue siendo un bloque (márgenes y anchos de siempre)", () => {
    const contenido = cuerpo(sinMedia(css), ".kapi .kapi-frame__content");
    expect(valor(contenido, "display")).toBeUndefined();
    expect(valor(contenido, "flex-direction")).toBeUndefined();
  });

  it("con `KapiStack fill` o `KapiTable fill` como hijo, el contenido es una columna flex", () => {
    const contenido = cuerpo(sinMedia(css), LLENA);
    expect(valor(contenido, "display")).toBe("flex");
    expect(valor(contenido, "flex-direction")).toBe("column");
  });

  it("ahí los hermanos no se aplastan salvo que pidan llenar: `flex-shrink: 0` con especificidad cero", () => {
    expect(valor(cuerpo(sinMedia(css), `:where(${LLENA} > *)`), "flex-shrink")).toBe("0");
  });

  it("con un riel en el cuerpo, el flotante de reabrir se apoya sobre la barra del riel", () => {
    expect(
      valor(
        cuerpo(bloqueCelular(css), ".kapi .kapi-frame__body:has(> .kapi-rail)"),
        "--kapi-ctxslot-fab-floor"
      )
    ).toBe("calc(var(--kapi-rail-bar-h) + env(safe-area-inset-bottom, 0px))");
  });
});

describe("4. KapiTable card dentro de una KapiCard va plana", () => {
  const css = leer("components/data/KapiTable.css");
  // Anidada bajo `.kapi`: pesa (0,4,0) y le gana a `--card` y a su `:not(:has(.kapi-tablefoot))`.
  const SEL = ":is(.kapi-card) .kapi-table-shell.kapi-table-shell--card";

  it("sin relleno, radio, fondo ni sombra", () => {
    const plana = cuerpo(css, SEL);
    expect(valor(plana, "padding")).toBe("0");
    expect(valor(plana, "border-radius")).toBe("0");
    expect(valor(plana, "background")).toBe("none");
    expect(valor(plana, "box-shadow")).toBe("none");
  });
});
