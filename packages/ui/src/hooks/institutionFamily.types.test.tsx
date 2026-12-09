/**
 * Guardia del CONTRATO DE FAMILIA: qué puede vestir una institución y qué no.
 *
 * La dirección del dueño (2026-12-02) es que dos sistemas con **layout distinto y colores
 * distintos** se sigan leyendo como de la misma familia. Eso no lo logra una paleta compartida —si
 * todos usan el mismo color no se distinguen, que es justo lo que `accent` vino a evitar—, sino el
 * reparto de abajo: lo que un preset de institución alcanza, y lo que NO alcanza.
 *
 * Lo que `KapiInstitutionPreset` alcanza es la PIEL: por esquema, **cuatro colores** (página,
 * tarjeta, línea y tinta) y **dos familias tipográficas**, más los radios. Nada más. Son seis claves
 * en total, pero no seis colores: la distinción importa porque el test de abajo las enumera y leerlas
 * como «seis colores» hace buscar dos que no existen.
 *
 * Lo que NO alcanza es el ESQUELETO, y ahí vive la familia:
 *
 * - el ritmo: `--kapi-space-N`, la escala de 2px;
 * - la proporción: la escala de tamaños (`xs`…`xl`, `--kapi-ctl-h*`) y la tipográfica
 *   (`--kapi-fs-*`), de la que una institución cambia la FAMILIA pero no los TAMAÑOS;
 * - el movimiento: `--kapi-ease` y `--kapi-dur-*`;
 * - la elevación: las recetas de `--kapi-shadow-*`;
 * - los anillos de foco, los tonos semánticos, y la forma de cada componente.
 *
 * Por eso el Portal puede redondear en píldora (`control: "999px"`) y gestión en `10px`, con
 * tipografías y primarios distintos, y las dos pantallas siguen teniendo el mismo pulso: los
 * mismos saltos de espaciado, los mismos altos de control, la misma curva al abrir un panel.
 *
 * **Y ese reparto hoy se sostiene por OMISIÓN**, que es exactamente lo que este archivo viene a
 * arreglar. La familia no está garantizada por nada: está garantizada por lo que el tipo no
 * incluye. `publicApi.test.ts` fija los NOMBRES de los tipos públicos, no sus FORMAS, así que
 * agregarle `space` o `fontSize` al preset no pone nada en rojo — y el día que pase, cada
 * institución empieza a correr su propio ritmo y la familia se deshace sin que ningún test lo
 * note. Un preset más ancho no es una feature: es el fin del parecido.
 *
 * Si mañana se decide a propósito que una institución sí pueda mover el ritmo, se cambia la lista
 * de acá **en el mismo commit**, y entonces la decisión se ve en el diff en vez de colarse.
 *
 * **Quién verifica este archivo: `pnpm typecheck`, NO vitest.** `expectTypeOf` no ejecuta nada —es
 * un no-op en runtime—, así que correr este test siempre da verde, incluso con la aserción mal.
 * Lo que lo pone en rojo es `tsc --noEmit`. Verificado mutando: agregar `"space"` a las claves
 * esperadas produce `TS2344`, y la corrida de vitest no se entera.
 */
import { describe, expectTypeOf, it } from "vitest";
import type { KapiInstitutionColors, KapiInstitutionPreset } from "./institutionLogic";
import type { KapiThemeRadii } from "./themeDeriveLogic";

describe("contrato de familia: la piel es de la institución, el esqueleto es de la librería", () => {
  it("un preset viste label, acento y marca, y nada más", () => {
    expectTypeOf<keyof KapiInstitutionPreset>().toEqualTypeOf<"label" | "accent" | "brand">();
  });

  it("la marca son los dos esquemas y los radios: ni espaciado, ni tamaños, ni movimiento", () => {
    expectTypeOf<keyof KapiInstitutionPreset["brand"]>().toEqualTypeOf<"light" | "dark" | "radii">();
  });

  it("cada esquema fija seis cosas: cuatro colores y dos familias tipográficas", () => {
    expectTypeOf<keyof KapiInstitutionColors>().toEqualTypeOf<
      "bg" | "card" | "line" | "ink" | "font" | "fontHeading"
    >();
  });

  /**
   * Los radios son el único tramo de forma que una institución mueve, y por eso importa que sean
   * ANCLAS DE NIVEL y no una lista suelta: se fija el nivel (control, caja, superficie) y los
   * demás radios se derivan. Un preset puede correr los tres niveles, pero no armar una mezcla
   * incoherente donde un botón redondee como una tarjeta y un textarea como un chip.
   */
  it("los radios son tres anclas de nivel más el squircle, no un radio por componente", () => {
    expectTypeOf<keyof KapiThemeRadii>().toEqualTypeOf<"control" | "box" | "surface" | "squircle">();
  });

  /**
   * Las familias tipográficas son obligatorias; los cuatro neutros, opcionales. Un preset que los
   * omite deja que `accent` tiña el fondo de cada sistema; uno que los trae los fija para todos.
   */
  it("los neutros son opcionales y las tipografías no", () => {
    expectTypeOf<{ font: string; fontHeading: string }>().toMatchTypeOf<KapiInstitutionColors>();
    expectTypeOf<{
      bg: string;
      card: string;
      line: string;
      ink: string;
    }>().not.toMatchTypeOf<KapiInstitutionColors>();
  });
});
