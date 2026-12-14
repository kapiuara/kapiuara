import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";
import { buttonClasses } from "../components/inputs/KapiButton";
import { clusterProps, gridProps } from "../components/layout/layoutPrimitives";

/*
 * Tarjetas apretadas (2.28): un resumen en `KapiGrid cols={2} responsive` con tarjetas que llevan un
 * contador en el título, un botón «Ver mesas» en las acciones y renglones título/detalle. En una
 * columna de ~530px la grilla seguía en dos columnas de ~260px: el contador bajaba debajo del título,
 * el botón se partía en dos líneas y el detalle corto («Comisión A») también. jsdom no aplica CSS: se
 * mira la fuente. Una regla por test.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = (path: string) => parseRules(readFileSync(join(SRC, path), "utf8"));
const prop = (rules: ReturnType<typeof parseRules>, selector: (s: string) => boolean, name: string) =>
  rules.find((r) => selector(r.selector) && r.props.has(name))?.props.get(name)?.value;

describe("tarjetas apretadas", () => {
  it("KapiGrid cols + responsive baja columnas cuando cada una quedaría por debajo de su mínimo", () => {
    const template = prop(
      css("components/layout/layout-primitives.css"),
      (s) => s.endsWith(".kapi-gridx--cols"),
      "grid-template-columns"
    );
    expect(template).toContain("auto-fill");
    expect(template).toContain("var(--kapi-grid-col-min, 20rem)");
    expect(template).toContain("var(--kapi-grid-cols)");
    expect(template).toContain("var(--kapi-grid-gap)");
  });

  it("KapiGrid responsive pasa su gap por la variable que usa el cálculo de columnas", () => {
    expect(gridProps({ cols: 2, responsive: true, gap: 12 }).style).toEqual({
      "--kapi-grid-cols": 2,
      "--kapi-grid-gap": "12px"
    });
  });

  it("el header de KapiCard: el título cede, las acciones bajan enteras al renglón de abajo", () => {
    const rules = css("components/layout/KapiCard.css");
    expect(prop(rules, (s) => s.endsWith(".kapi-panelcard__head"), "flex-wrap")).toBe("wrap");
    // Baja entera (no se encoge para entrar al lado del título: la base es su contenido), pero en su
    // renglón no pasa del ancho de la tarjeta y parte sus botones (2.29.0: «Ver materias» quedaba a
    // 515px en un teléfono de 390 porque la caja medía lo que sus cuatro botones en fila).
    const actions = (p: string) => prop(rules, (s) => s.endsWith(".kapi-panelcard__actions"), p);
    expect(actions("flex")).toBe("0 1 auto");
    expect(actions("max-width")).toBe("100%");
    expect(actions("min-width")).toBe("0");
    expect(actions("flex-wrap")).toBe("wrap");
    expect(prop(rules, (s) => s.endsWith('.kapi-panelcard__head > [data-slot="card-title"]'), "flex")).toBe(
      "1 1 auto"
    );
  });

  it("KapiButton no parte su texto en dos líneas, salvo `wrap`", () => {
    expect(prop(css("styles/kapi.css"), (s) => s.endsWith(".kapi-btn"), "white-space")).toBe("nowrap");
    expect(buttonClasses({ wrap: true }).split(" ")).toContain("kapi-btn--wrap");
    expect(buttonClasses({}).split(" ")).not.toContain("kapi-btn--wrap");
    expect(
      prop(css("components/inputs/KapiButton.css"), (s) => s.endsWith(".kapi-btn--wrap"), "white-space")
    ).toBe("normal");
  });

  it("un renglón título/detalle (cluster sin wrap, entre extremos): el detalle corto no se parte", () => {
    expect(clusterProps({ wrap: false, justify: "between" }).className).toBe(
      "kapi-clusterx kapi-clusterx--nowrap kapi-clusterx--between"
    );
    const rules = css("components/layout/layout-primitives.css");
    const detail = (s: string) =>
      s.endsWith(".kapi-clusterx--nowrap.kapi-clusterx--between > :not(:first-child)");
    expect(prop(rules, detail, "flex-shrink")).toBe("0");
    expect(prop(rules, detail, "max-width")).toBe("50%");
    expect(
      prop(
        rules,
        (s) => s.endsWith(".kapi-clusterx--nowrap.kapi-clusterx--between > :first-child"),
        "min-width"
      )
    ).toBe("0");
  });
});
