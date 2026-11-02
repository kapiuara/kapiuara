import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Un componente público que no está en el CHANGELOG pone este gate en rojo.
 *
 * POR QUÉ EXISTE. En la 0.11.0 el CHANGELOG salió incompleto: le faltaban `KapiEventCalendar`, el
 * rename de `kapi-filterchip` —que es un BREAKING— y `label`/`icon` en los pickers de fecha. Se
 * completó a mano, después de publicar.
 *
 * Y un CHANGELOG incompleto no es un problema de prolijidad: es lo que hace que un consumidor
 * escriba en su código «esto todavía no está publicado» y esa nota sobreviva tres versiones. Pasó
 * con la familia de gráficos: una app dibujó comparaciones con barras de progreso durante meses,
 * con `KapiBarChart` instalado, porque un comentario cierto en la 0.10.0 quedó viejo y nada lo
 * contradijo.
 *
 * EL GATE NO LEE GIT, a propósito. Comparar contra la rama base haría falso en un rebase y
 * obligaría a tener el remoto. Acá alcanza con exigir que cada componente público aparezca ALGUNA
 * VEZ en el archivo: un componente nuevo no está, y el gate lo nombra. No prueba que lo escrito sea
 * bueno —eso no lo prueba ningún test— pero sí que no se olvidó.
 *
 * NO cubre props nuevas en un componente que ya existe: su nombre ya está en el archivo. Para eso
 * está la disciplina de `publicApi.test.ts`, que fija la superficie nombre por nombre y obliga a
 * tocar la lista en el mismo commit que la API.
 */

const DIR = dirname(fileURLToPath(import.meta.url));
const leer = (...partes) => readFileSync(join(DIR, "..", ...partes), "utf8");

/**
 * Los que existían antes de que el CHANGELOG se escribiera con este detalle. Son primitivas de la
 * 0.1.0 y no se documentan retroactivamente: la lista está acá para que el gate arranque en verde
 * sin inventar historia. NO se le agrega nada: un componente nuevo va al CHANGELOG, no acá.
 */
const ANTERIORES_AL_CHANGELOG_DETALLADO = [
  "KapiAvatarGroup",
  "KapiCard",
  "KapiCardBody",
  "KapiCardFooter",
  "KapiCardHeader",
  "KapiCluster",
  "KapiCurrencyInput",
  "KapiDniInput",
  "KapiEmpty",
  "KapiGrid",
  "KapiIconTile",
  "KapiNumberStepper",
  "KapiScrollArea",
  "KapiStack",
  "KapiTabPanel",
  "KapiThemeContext"
];

/** Los nombres fijados en `publicApi.test.ts`, que es la fuente de verdad de la superficie. */
const componentesPublicos = () => {
  const fuente = leer("src", "publicApi.test.ts");
  const lista = /const PUBLIC_RUNTIME_API[^=]*=\s*\[(.*?)\];/s.exec(fuente);
  if (!lista) throw new Error("no se encontró PUBLIC_RUNTIME_API en src/publicApi.test.ts");
  return [...lista[1].matchAll(/"(Kapi[A-Za-z0-9_]+)"/g)].map((m) => m[1]);
};

describe("cobertura del CHANGELOG", () => {
  it("cada componente público aparece en el CHANGELOG", () => {
    const changelog = leer("CHANGELOG.md");
    const exentos = new Set(ANTERIORES_AL_CHANGELOG_DETALLADO);
    const sinDocumentar = componentesPublicos().filter(
      (nombre) => !exentos.has(nombre) && !changelog.includes(nombre)
    );
    expect(
      sinDocumentar,
      "agregá su entrada al CHANGELOG en el mismo commit que lo exporta"
    ).toEqual([]);
  });

  it("la lista de exentos no se usa para saltear un componente que sí existe hoy", () => {
    // Si alguien agrega un nombre nuevo a la lista de exentos en vez de documentarlo, esto no lo
    // ve. Lo que sí se verifica es que la lista no junte nombres muertos, que es cómo una lista de
    // excepciones se vuelve un cajón: todo exento tiene que seguir siendo un componente público.
    const publicos = new Set(componentesPublicos());
    const fantasmas = ANTERIORES_AL_CHANGELOG_DETALLADO.filter((n) => !publicos.has(n));
    expect(fantasmas, "sacá de la lista lo que ya no se exporta").toEqual([]);
  });
});
