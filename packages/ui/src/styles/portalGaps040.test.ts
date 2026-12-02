import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Cuatro huecos que encontró un consumidor real al pasar a la 0.39: en los cuatro la app tenía que
 * pisar un selector de la librería (`.kapi .kapi-x { … }`) para cambiar una decisión visual, que es
 * justo lo que las variables `--kapi-<componente>-*` existen para evitar. Los cuatro son de CSS e
 * invisibles para jsdom (no aplica estilos), así que se miran en la fuente, desde disco: vitest
 * vacía los imports de CSS.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const leer = (...ruta: string[]) =>
  readFileSync(join(AQUI, "..", "components", ...ruta), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Cuerpo de la regla cuyo selector (lista completa, sin espacios de sobra) es exactamente `selector`. */
const cuerpo = (css: string, selector: string): string | undefined => {
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const lista = (sel ?? "")
      .split(",")
      .map((s) => s.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    if (lista.includes(selector)) return body;
  }
  return undefined;
};

/** Texto sin espacios, para comparar declaraciones sin depender de cómo Prettier parte las líneas. */
const plano = (s: string | undefined) => (s ?? "").replace(/\s+/g, "");

describe("KapiAppBar: alineación vertical del contenido de `nav`", () => {
  it("`__nav` alinea sus hijos con `--kapi-appbar-nav-align`, y por defecto los estira como hasta ahora", () => {
    const css = leer("layout", "KapiAppBar.css");
    expect(plano(cuerpo(css, ".kapi-appbar__nav"))).toContain(
      "align-items:var(--kapi-appbar-nav-align,stretch)"
    );
  });
});

describe("KapiAuthLayout: la banda", () => {
  const css = leer("layout", "KapiAuthLayout.css");

  it("un botón `ghost` en `bandActions` toma la tinta de la banda, no la suya", () => {
    // `.kapi .kapi-btn--ghost` es (0,2,0); con el contenedor delante gana por especificidad, no por
    // orden de hojas (que con CSS por componente sigue el grafo de imports).
    expect(plano(cuerpo(css, ".kapi .kapi-auth__actions .kapi-btn--ghost"))).toContain("color:inherit");
  });

  it("la fuente, el tamaño y el peso del nombre de marca son variables con default en un token", () => {
    const brand = plano(cuerpo(css, ".kapi .kapi-auth__brand"));
    expect(brand).toContain("font-family:var(--kapi-authlayout-brand-font,var(--kapi-font))");
    expect(brand).toContain("font-size:var(--kapi-authlayout-brand-size,var(--kapi-fs-lg))");
    expect(brand).toContain("font-weight:var(--kapi-authlayout-brand-weight,700)");
  });
});

describe("KapiPageHeader `bleed`: el relleno mínimo", () => {
  it("el piso del relleno interno es `--kapi-pageheader-bleed-pad-min`, por defecto `--kapi-space-8`", () => {
    const css = leer("layout", "KapiPageHeader.css");
    const regla = plano(cuerpo(css, ".kapi-pageheader--bleed"));
    expect(regla).toContain("padding-inline:max(var(--kapi-pageheader-bleed-pad-min,var(--kapi-space-8)),");
  });
});
