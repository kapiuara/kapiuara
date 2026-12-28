import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * RTL en el CSS: todo lo que depende del lado va con propiedades lógicas (`inset-inline-start`,
 * `margin-inline-end`, `text-align: start`…), que en LTR valen lo mismo que left/right y en RTL se
 * espejan solas. Una declaración física nueva pone esto en rojo, salvo que esté en la lista de abajo,
 * que dice por qué ESA declaración tiene que seguir siendo física. Se miran las propiedades de lado
 * (`left`, `right`, `margin-left`, `padding-right`, `border-left…`, radios de esquina), `text-align`,
 * `float` y los gradientes `to left`/`to right`. Los `translateX` no: su signo se revisa a mano (los
 * que dependen del lado leen `--kapi-inline-sign`).
 */

/** Declaraciones físicas a propósito, por archivo (texto exacto `propiedad: valor`) y por qué. */
const KEPT_PHYSICAL: Record<string, { reason: string; decls: readonly string[] }> = {
  "styles/kapi.css": {
    reason: "Indicador deslizante (`left: 0` + translate medido con rects físicos).",
    decls: ["left: 0"]
  },
  "components/inputs/checkControl.css": {
    reason: "Tilde del checkbox: un glifo que no se espeja.",
    decls: ["left: 6px"]
  },
  "components/overlays/KapiTooltip.css": {
    reason:
      "Burbuja de KapiTooltip (su `data-side` ya es físico: `start`/`end` se resuelven en JS; con " +
      "popover se ubica en coordenadas de viewport) y su flecha, que sale del borde de la burbuja que " +
      "mira al disparador: ese lado es el mismo `data-side`.",
    decls: [
      "left: calc(100% + 10px)",
      "left: auto",
      "right: calc(100% + 10px)",
      "right: auto",
      "left: var(--kapi-tip-x, 0)",
      "right: 100%",
      "border-right-color: var(--kapi-tip-bg)",
      "left: 100%",
      "border-left-color: var(--kapi-tip-bg)",
      "left: 50%",
      "left: calc(50% - var(--kapi-tip-shift, 0px))"
    ]
  },
  "styles/touch.css": {
    reason: "Centrado del área táctil (`left: 50%` + `translate(-50%)`): no depende del lado.",
    decls: ["left: 50%"]
  },
  "components/data/KapiBarChart.css": {
    reason: "Centrado del valor sobre la barra (`left: 50%` + `translateX(-50%)`): no depende del lado.",
    decls: ["left: 50%"]
  },
  "components/data/KapiLineChart.css": {
    reason:
      'El plot de líneas es una serie en el tiempo y va siempre de izquierda a derecha (`dir="ltr"` ' +
      "en el plot): los puntos salen de coordenadas x físicas del SVG.",
    decls: [
      "padding-left: var(--kapi-linechart-gutter)",
      "padding-right: var(--kapi-linechart-end)",
      "left: 0",
      "right: 0",
      "right: calc(100% + var(--kapi-space-3))",
      "left: var(--kapi-chart-x)",
      "left: calc(100% + var(--kapi-space-4))",
      "left: var(--kapi-linechart-gutter)",
      "right: var(--kapi-linechart-end)",
      "margin-left: 0"
    ]
  },
  "components/data/KapiScatterChart.css": {
    reason:
      "Los dos ejes son numéricos y crecientes, así que el plot va siempre de izquierda a derecha " +
      '(`dir="ltr"` en el plot), igual que el de líneas: la posición de cada punto sale de una ' +
      "coordenada x física.",
    decls: [
      "padding-left: var(--kapi-scatterchart-gutter)",
      "left: 0",
      "right: 0",
      "right: calc(100% + var(--kapi-space-3))",
      "left: var(--kapi-chart-x)"
    ]
  },
  "components/data/KapiSparkline.css": {
    reason: "El último punto acompaña al SVG, que no se espeja: la tendencia se lee de izquierda a derecha.",
    decls: ["left: var(--kapi-chart-x)"]
  },
  "components/data/KapiTable.css": {
    reason:
      'Máscara del borde final: la de LTR y su override `[dir="rtl"]` (un gradiente no tiene lado lógico).',
    decls: [
      "mask-image: linear-gradient(to left, transparent 0, #000 24px)",
      "mask-image: linear-gradient(to right, transparent 0, #000 24px)"
    ]
  },
  "components/feedback/KapiOfflineBanner.css": {
    reason: "Centrado horizontal (`left: 50%` + `translateX(-50%)`): no depende del lado.",
    decls: ["left: 50%"]
  },
  "components/feedback/KapiFab.css": {
    reason:
      "Panel del FAB: su lado sale del rincón físico (o de dónde quedó el botón arrastrado, medido con " +
      "rects), así que `up-end` es la derecha de la pantalla en las dos direcciones.",
    decls: ["right: 0", "left: 0"]
  },
  "components/overlays/KapiOffcanvas.css": {
    reason:
      'El cascarón del offcanvas se acomoda en físico (`dir="ltr"` en RTL; `start`/`end` ya llegan ' +
      "resueltos a `left`/`right`): companion y tirador de resize van del lado físico del panel.",
    decls: [
      "margin-right: 0",
      "margin-right: var(--kapi-offc-gap)",
      "margin-left: 0",
      "left: 0",
      "left: auto",
      "right: 0",
      "left: 3px",
      "right: 3px"
    ]
  }
};

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
  );
const rel = (p: string) => relative(SRC, p).split(sep).join("/");

const PHYSICAL_PROP =
  /^(left|right|margin-(left|right)|padding-(left|right)|border-(left|right)(-\w+)?|border-(top|bottom)-(left|right)-radius|scroll-(margin|padding)-(left|right))$/;

/** Declaraciones `prop: valor` de una hoja, sin comentarios (multilínea incluidas). */
const declarationsOf = (css: string): string[] =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split(/[;{}]/)
    .map((d) => d.replace(/\s+/g, " ").trim())
    .filter((d) => /^[a-z-]+\s*:/.test(d))
    .map((d) => d.replace(/^([a-z-]+)\s*:\s*/, "$1: "));

/** ¿La declaración depende del lado físico? */
const isPhysical = (decl: string): boolean => {
  const [prop = "", ...rest] = decl.split(": ");
  const value = rest.join(": ");
  if (PHYSICAL_PROP.test(prop)) return true;
  if ((prop === "text-align" || prop === "float" || prop === "clear") && /^(left|right)\b/.test(value))
    return true;
  return /\bto (left|right)\b/.test(value);
};

describe("CSS y RTL", () => {
  it("detecta propiedades físicas y deja pasar las lógicas", () => {
    const decls = declarationsOf(
      ".a { left: 0; inset-inline-start: 0; text-align: right; text-align: end; margin-left: 2px;\n" +
        "background: linear-gradient(\n  to right,\n  red 0,\n  blue 100%\n); border-top-left-radius: 4px; }"
    );
    expect(decls.filter(isPhysical)).toEqual([
      "left: 0",
      "text-align: right",
      "margin-left: 2px",
      "background: linear-gradient( to right, red 0, blue 100% )",
      "border-top-left-radius: 4px"
    ]);
  });

  it("no hay declaraciones físicas fuera de las que dicen por qué", () => {
    const offenders = walk(SRC)
      .filter((f) => f.endsWith(".css"))
      .flatMap((f) => {
        const kept = new Set(KEPT_PHYSICAL[rel(f)]?.decls ?? []);
        return declarationsOf(readFileSync(f, "utf8"))
          .filter((d) => isPhysical(d) && !kept.has(d))
          .map((d) => `${rel(f)} → ${d}`);
      });
    expect([...new Set(offenders)]).toEqual([]);
  });

  it("cada excepción sigue existiendo (una que ya no está se borra de la lista)", () => {
    const stale = Object.entries(KEPT_PHYSICAL).flatMap(([file, { decls }]) => {
      const present = new Set(declarationsOf(readFileSync(join(SRC, file), "utf8")));
      return decls.filter((d) => !present.has(d)).map((d) => `${file} → ${d}`);
    });
    expect(stale).toEqual([]);
  });
});
