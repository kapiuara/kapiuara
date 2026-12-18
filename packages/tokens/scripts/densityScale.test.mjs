import { readFile } from "node:fs/promises";

import { describe, expect, it } from "vitest";

import { parseTokensCss, TOKENS_CSS_PATH } from "./tokensFromCss.mjs";

const css = await readFile(TOKENS_CSS_PATH, "utf8");

/** Declarations of every `.kapi[data-density="<name>"] { … }` block, by density name. */
const densityBlocks = (source) => {
  const blocks = {};
  for (const match of source.matchAll(/^\.kapi:where\(\[data-density="([a-z]+)"\]\) \{([^}]*)\}/gm)) {
    blocks[match[1]] = Object.fromEntries(
      [...match[2].matchAll(/(--kapi-[a-z0-9-]+):\s*([^;]+);/g)].map(([, name, value]) => [
        name,
        value.trim()
      ])
    );
  }
  return blocks;
};

const px = (value) => Number(/^(\d+)px$/.exec(value)?.[1]);

describe("la escala de densidad de tokens.css", () => {
  const blocks = densityBlocks(css);
  const { light } = parseTokensCss(css);
  /* Los cinco altos de control son UNA escala (xs < sm < md < lg < xl). `--kapi-row-y` va con ellos en el
     mismo eje —qué tan apretada está la interfaz— pero no es parte de esa escala: una tabla no es
     un control. Por eso se ordena contra su propia base y no entra en la comparación xs…xl. */
  const scale = ["--kapi-ctl-h-xs", "--kapi-ctl-h-sm", "--kapi-ctl-h", "--kapi-ctl-h-lg", "--kapi-ctl-h-xl"];
  const ROW_Y = "--kapi-row-y";
  /* El relleno vertical del encabezado de página es espacio, como la sangría de fila. NO está su tamaño de
     título (`--kapi-pageheader-title-fs`): es jerarquía tipográfica y la densidad no la mueve. */
  const PAGEHEADER_PAD_Y = "--kapi-pageheader-pad-y";
  const movidos = [...scale, ROW_Y, PAGEHEADER_PAD_Y];

  it("define exactamente las dos densidades que no son la de base", () => {
    expect(Object.keys(blocks).sort()).toEqual(["comfortable", "compact"]);
  });

  it.each(["compact", "comfortable"])(
    "%s mueve los cinco tamaños de control, la sangría de fila y el relleno del encabezado, ni uno menos (un token que falta deja una UI a medio densificar sin avisar)",
    (name) => {
      expect(Object.keys(blocks[name]).sort()).toEqual([...movidos].sort());
    }
  );

  it("sólo toca tokens que el bloque base define (si no, el override no tiene de dónde partir)", () => {
    const base = light.map(({ name }) => name);
    for (const block of Object.values(blocks))
      for (const name of Object.keys(block)) expect(base).toContain(name);
  });

  it("ordena compact < default < comfortable en cada tamaño, y xs < sm < md < lg < xl dentro de cada densidad", () => {
    const base = Object.fromEntries(
      light.filter(({ name }) => movidos.includes(name)).map((t) => [t.name, t.value])
    );
    for (const name of movidos) {
      expect(px(blocks.compact[name]), name).toBeLessThan(px(base[name]));
      expect(px(blocks.comfortable[name]), name).toBeGreaterThan(px(base[name]));
    }
    for (const set of [base, blocks.compact, blocks.comfortable]) {
      for (let i = 1; i < scale.length; i++) {
        expect(px(set[scale[i - 1]]), `${scale[i - 1]} < ${scale[i]}`).toBeLessThan(px(set[scale[i]]));
      }
    }
  });

  it("no cuenta como token del sistema: el espejo TS sigue siendo sólo claro + oscuro", () => {
    const { light: lightNames } = parseTokensCss(css);
    expect(lightNames.map(({ name }) => name)).toContain("--kapi-ctl-h");
    // Si el parser leyera los bloques de densidad como claros, habría tokens repetidos.
    const names = lightNames.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
  });
});
