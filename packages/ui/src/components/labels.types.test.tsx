/**
 * Guardia de tipos de TODOS los textos de la librería (prop `labels`).
 *
 * El contrato de `KapiLabelsOverride` (ver `labelsLogic.ts`) es que "cada clave puede faltar o venir
 * en `undefined`": el consumidor pisa una sola clave y las demás quedan en su default. Una clave de
 * labels que se llame igual que un miembro de `Object.prototype` rompe ese contrato para el tipo
 * entero, no sólo para esa clave: TypeScript ve el miembro heredado en el tipo aparente de todo
 * objeto literal, compara `() => Object` contra `string` y rechaza la prop completa. Pasó de verdad
 * con `valueOf` en `KapiFacetedSearchLabels`, y el único síntoma era un TS2322 que le nombraba al
 * consumidor una clave que nunca escribió.
 *
 * Por eso el barrido es sobre el registro entero y no sobre un componente: el defecto es de clase, y
 * el día que alguien agregue `toString` o `constructor` a unos labels nuevos esto se pone en rojo en
 * `pnpm typecheck` nombrando al componente culpable, antes de que lo descubra un consumidor
 * compilando su app.
 */
import { describe, expectTypeOf, it } from "vitest";
import type { KapiLabelsOverride } from "./labelsLogic";
import type { KapiLabelRegistry } from "./locale/labelRegistry";
import type { KapiCalendarLabels } from "./inputs/datePickerLogic";
import type { KapiPaginationFooterLabels } from "./data/KapiPaginationFooter";

/**
 * Los miembros que `Object.prototype` le presta a todo objeto literal. La lista va escrita para que
 * se lea, y un test de acá abajo la ata a `keyof typeof Object.prototype` (se escribe así, y no
 * `keyof Object`, porque la regla `no-wrapper-object-types` del lint prohíbe nombrar el tipo
 * `Object`): si una versión de las libs de TypeScript suma un miembro, el barrido no se queda corto
 * en silencio.
 */
type ObjectPrototypeKey =
  | "constructor"
  | "hasOwnProperty"
  | "isPrototypeOf"
  | "propertyIsEnumerable"
  | "toLocaleString"
  | "toString"
  | "valueOf";

/** Claves de `L` que choca(ría)n con un miembro heredado de `Object.prototype`. */
type PrototypeClash<L> = Extract<keyof L, ObjectPrototypeKey>;

/**
 * Los tipos de labels sin clave propia en `KapiLabelRegistry`, para que el barrido cubra la librería
 * entera. `KapiCalendarLabels` ya llega por `calendar` (`KapiDateRangePickerLabels` lo intersecta),
 * pero `KapiDatePicker` y `KapiCalendar` lo usan directo en su prop `labels`;
 * `KapiPaginationFooterLabels` es de un subcomponente que los recibe completos, sin override.
 */
type UnregisteredLabels = {
  calendarDirect: KapiCalendarLabels;
  paginationFooter: KapiPaginationFooterLabels;
};

/** Todo tipo de labels de la librería, indexado por el componente (o familia) que lo usa. */
type AllLabels = KapiLabelRegistry & UnregisteredLabels;

/**
 * Las claves de `R` cuyos labels tienen una clave prestada de `Object.prototype`. Tiene que dar
 * `never`; si no, el error de typecheck nombra al componente culpable en vez de hablar de booleanos.
 */
type ComponentsWithPrototypeClash<R> = {
  [K in keyof R]: [PrototypeClash<R[K]>] extends [never] ? never : K;
}[keyof R];

/** `true` si nadie choca; si alguien choca, es su nombre, para que el error lo diga. */
type ClashReport<R> = [ComponentsWithPrototypeClash<R>] extends [never]
  ? true
  : ComponentsWithPrototypeClash<R>;

describe("claves de labels contra Object.prototype", () => {
  it("ningún tipo de labels de la librería usa una clave de Object.prototype", () => {
    expectTypeOf<ClashReport<AllLabels>>().toEqualTypeOf<true>();
  });

  it("la lista de miembros prohibidos es la de Object, sin quedarse corta", () => {
    expectTypeOf<ObjectPrototypeKey>().toEqualTypeOf<keyof typeof Object.prototype>();
  });

  it("el barrido no es vacío: detecta la clase de defecto que lo motivó", () => {
    type Broken = { placeholder: string; valueOf: string };
    type Fixture = { roto: Broken; sano: { placeholder: string; valuePrefix: string } };
    expectTypeOf<PrototypeClash<Broken>>().toEqualTypeOf<"valueOf">();
    expectTypeOf<ClashReport<Fixture>>().toEqualTypeOf<"roto">();
  });

  it("una clave prestada rompe el override parcial del tipo entero, no sólo de esa clave", () => {
    type Broken = { placeholder: string; valueOf: string };
    // @ts-expect-error — TS2322 en 'valueOf', una clave que este literal no escribió. El defecto.
    const broken: KapiLabelsOverride<Broken> = { placeholder: "Buscar…" };
    void broken;
    const sane: KapiLabelsOverride<{ placeholder: string; valuePrefix: string }> = {
      placeholder: "Buscar…"
    };
    expectTypeOf(sane.placeholder).toEqualTypeOf<string | undefined>();
  });
});
