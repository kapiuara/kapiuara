import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * La densidad llega a las FILAS de tabla, no sólo a los controles.
 *
 * `density` promete en su JSDoc «qué tan apretados o holgados son los controles», y durante mucho
 * tiempo cumplió sólo eso: movía los tres `--kapi-ctl-h*` y una tabla no se enteraba, porque su
 * padding de celda estaba clavado en `13px`. Una pantalla administrativa que pedía `compact` se
 * quedaba con las tablas igual de holgadas, que es justo donde más se nota.
 *
 * jsdom no aplica CSS, así que esto no mide píxeles: lee las dos hojas del disco y comprueba que la
 * regla de celda LEA el token y que el token se mueva con la densidad. El comentario del bloque de
 * densidad en tokens.css dice que «un token más acá sin que los controles lo lean dejaría una UI a
 * medio densificar»; esto es lo que lo comprueba para las tablas.
 */
const here = dirname(fileURLToPath(import.meta.url));
const tokensCss = readFileSync(join(here, "../../../tokens/tokens.css"), "utf8");
const tableCss = readFileSync(join(here, "../components/data/KapiTable.css"), "utf8");

const ROW_Y = "--kapi-row-y";

/** Valor de un token en un bloque, buscado por su selector. */
const tokenIn = (selector: string, name: string): string | undefined => {
  const block = new RegExp(`${selector.replace(/[.[\]()"=*]/g, "\\$&")} \\{([^}]*)\\}`, "m").exec(tokensCss);
  if (!block) return undefined;
  return new RegExp(`${name}:\\s*([^;]+);`).exec(block[1]!)?.[1]?.trim();
};

const px = (value: string | undefined) => Number(/^(\d+)px$/.exec(value ?? "")?.[1]);

describe("la densidad llega a las filas de tabla", () => {
  it("la celda lee el token en vez de un valor clavado", () => {
    const regla = /\.kapi-table2 th,\s*\n\s*\.kapi-table2 td \{([^}]*)\}/m.exec(tableCss);
    expect(regla, "no encuentro la regla de celda de .kapi-table2").not.toBeNull();
    const padding = /padding:\s*([^;]+);/.exec(regla![1]!)?.[1]?.trim();
    /* Se afirma el token y no «algo distinto de 13px»: con eso, cambiar el literal por otro literal
       pasaría igual, y lo que importa es que la densidad PUEDA moverlo. */
    expect(padding).toContain(`var(${ROW_Y})`);
  });

  it("el default no se mueve: 13px, los mismos de siempre", () => {
    // Si esto cambia, se mueven las baselines de TODA tabla, pida densidad o no.
    expect(px(tokenIn(".kapi", ROW_Y))).toBe(13);
  });

  it("compact aprieta y comfortable afloja, en ese orden", () => {
    const base = px(tokenIn(".kapi", ROW_Y));
    const compact = px(tokenIn('.kapi:where([data-density="compact"])', ROW_Y));
    const comfortable = px(tokenIn('.kapi:where([data-density="comfortable"])', ROW_Y));
    expect(compact).toBeLessThan(base);
    expect(comfortable).toBeGreaterThan(base);
  });
});
