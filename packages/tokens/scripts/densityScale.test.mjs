import { readFile } from "node:fs/promises";

import { describe, expect, it } from "vitest";

import { parseTokensCss, TOKENS_CSS_PATH } from "./tokensFromCss.mjs";

const css = await readFile(TOKENS_CSS_PATH, "utf8");

/** Declarations of every `.kapi[data-density="<name>"] { … }` block, by density name. */
const densityBlocks = (source) => {
  const blocks = {};
  for (const match of source.matchAll(/^\.kapi:where\(\[data-density="([a-z]+)"\]\) \{([^}]*)\}/gm)) {
    blocks[match[1]] = Object.fromEntries(
      [...match[2].matchAll(/(--kapi-[a-z0-9-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()])
    );
  }
  return blocks;
};

const px = (value) => Number(/^(\d+)px$/.exec(value)?.[1]);

describe("la escala de densidad de tokens.css", () => {
  const blocks = densityBlocks(css);
  const { light } = parseTokensCss(css);
  const scale = ["--kapi-ctl-h-sm", "--kapi-ctl-h", "--kapi-ctl-h-lg"];

  it("define exactamente las dos densidades que no son la de base", () => {
    expect(Object.keys(blocks).sort()).toEqual(["comfortable", "compact"]);
  });

  it.each(["compact", "comfortable"])(
    "%s mueve los tres tamaños de control, ni uno menos (un token que falta deja una UI a medio densificar sin avisar)",
    (name) => {
      expect(Object.keys(blocks[name]).sort()).toEqual([...scale].sort());
    }
  );

  it("sólo toca tokens que el bloque base define (si no, el override no tiene de dónde partir)", () => {
    const base = light.map(({ name }) => name);
    for (const block of Object.values(blocks)) for (const name of Object.keys(block)) expect(base).toContain(name);
  });

  it("ordena compact < default < comfortable en cada tamaño, y sm < md < lg dentro de cada densidad", () => {
    const base = Object.fromEntries(light.filter(({ name }) => scale.includes(name)).map((t) => [t.name, t.value]));
    for (const name of scale) {
      expect(px(blocks.compact[name]), name).toBeLessThan(px(base[name]));
      expect(px(blocks.comfortable[name]), name).toBeGreaterThan(px(base[name]));
    }
    for (const set of [base, blocks.compact, blocks.comfortable]) {
      expect(px(set["--kapi-ctl-h-sm"])).toBeLessThan(px(set["--kapi-ctl-h"]));
      expect(px(set["--kapi-ctl-h"])).toBeLessThan(px(set["--kapi-ctl-h-lg"]));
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
