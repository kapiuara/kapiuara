import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createProgramFromConfig, extractPropsDoc } from "./propsDoc.mjs";

/*
 * Un componente público que no está en el README no existe para quien lo busca.
 *
 * Medido antes de escribir este gate: 30 de 126 componentes no se nombraban en ninguna parte del
 * README. No eran sólo primitivas de layout: faltaban `KapiPopover`, `KapiStat`, `KapiTimeline`,
 * `KapiScrollArea`, `KapiEmpty` y `KapiLoading`, que son componentes de pleno derecho. Estaban en
 * la referencia de props generada del demo, sí, pero ahí se llega sabiendo el nombre; el README es
 * donde alguien se entera de que existen.
 *
 * El «Inventario de componentes» del README es a mano a propósito: se escribe una vez por
 * componente y este gate lo mantiene honesto, igual que `changelogCoverage.test.mjs` con el
 * CHANGELOG. Generarlo en el build no serviría: el README es un archivo estático que la gente lee
 * en GitHub y en npm, no una página del demo.
 *
 * El gate de abajo mira la dirección CONTRARIA, que es la que se pudre sola. El de arriba sólo ve
 * lo que falta: un componente nuevo sin documentar. Un nombre que el README sigue escribiendo
 * DESPUÉS de que se borró o se renombró le pasa por al lado, y ese es el que miente, porque el
 * lector no tiene cómo saber que no existe. Medido antes de escribirlo: de los 145 nombres `Kapi*`
 * del README, uno —`KapiPersonHeader`— no existía en ningún lado más que en una entrada vieja del
 * CHANGELOG. Sobrevivió a su propio borrado describiendo el tier `squircle` de los radios, que hoy
 * son el botón flotante y sus acciones y nada más.
 */

const PKG = join(import.meta.dirname, "..");
const SRC = join(PKG, "src") + "/";

/**
 * Nombres `Kapi*` que el README puede escribir sin que existan en la API pública, con el motivo.
 * Vacío a propósito: una excepción acá es deuda, no configuración.
 */
const FANTASMAS_PERMITIDOS = new Map();

/** Todo lo que `src/index.ts` exporta, valores y tipos: los tipos no existen en runtime. */
export const nombresPublicos = (program, entryFile) => {
  const checker = program.getTypeChecker();
  const fuente = program.getSourceFile(entryFile);
  const simbolo = fuente === undefined ? undefined : checker.getSymbolAtLocation(fuente);
  return new Set(
    (simbolo === undefined ? [] : checker.getExportsOfModule(simbolo)).map((s) => s.getName())
  );
};

describe("cobertura del README", () => {
  it("nombra todos los componentes públicos", { timeout: 60_000 }, () => {
    const program = createProgramFromConfig(join(SRC, "index.ts"), join(PKG, "tsconfig.json"));
    const { components } = extractPropsDoc(program, join(SRC, "index.ts"), { root: SRC });
    expect(components.length).toBeGreaterThan(0);

    const readme = readFileSync(join(PKG, "README.md"), "utf8");
    // Con backticks y límite de palabra: `KapiCard` no se da por nombrado porque exista
    // `KapiCardHeader`.
    const ausentes = components
      .map((c) => c.name)
      .filter((name) => !new RegExp(`\`${name}\\b`).test(readme));

    expect(ausentes, "agregalos al «Inventario de componentes» del README").toEqual([]);
  });

  it("no nombra componentes ni tipos que ya no existen", { timeout: 60_000 }, () => {
    const program = createProgramFromConfig(join(SRC, "index.ts"), join(PKG, "tsconfig.json"));
    const publicos = nombresPublicos(program, join(SRC, "index.ts"));
    expect(publicos.size).toBeGreaterThan(0);

    const readme = readFileSync(join(PKG, "README.md"), "utf8");
    // Con backtick de apertura y límite de palabra, igual que el gate de arriba: así no cuenta un
    // `KapiFoo` suelto dentro de una oración en prosa, que puede ser cualquier cosa.
    const nombrados = new Set([...readme.matchAll(/`(Kapi[A-Za-z0-9]+)\b/g)].map((m) => m[1]));
    // Sin este piso, un regex roto deja `nombrados` vacío y el gate pasa en verde sin haber mirado
    // nada. Hoy son 145; el piso es por abajo a propósito, para que no haya que tocarlo por cada
    // componente nuevo.
    expect(nombrados.size).toBeGreaterThan(100);
    const fantasmas = [...nombrados].filter(
      (n) => !publicos.has(n) && !FANTASMAS_PERMITIDOS.has(n)
    );

    expect(fantasmas, "el README los escribe pero `src/index.ts` no los exporta").toEqual([]);
  });
});
