import { describe, expectTypeOf, it } from "vitest";
import { KapiTable, type KapiTableColumn, type KapiTableKeyField } from "./KapiTable";

/*
 * El argumento de tipo de la CLAVE: de dónde sale, y por qué su default está acotado.
 *
 * `KapiTable` infiere `K` de `keyField`, pero sólo cuando el consumidor NO escribe ningún
 * argumento de tipo: TypeScript no infiere «el resto», así que al escribir uno —y escribir uno es
 * lo natural, porque `columns` ya pide el tipo de la fila— los demás caen a su default.
 *
 * Por eso el default es `KapiTableKeyField<T>` —las claves que valen `string | number`— y no
 * `keyof T`. Con `keyof T`, una fila con un `Date` hacía que `selectedIds` fuera
 * `string | number | Date` y un estado `number[]` dejaba de tipar sin que se entendiera por qué.
 *
 * Este archivo fija las tres formas, para que la diferencia esté a la vista.
 */

type Fila = { idmesa: number; materia: string; cuando: Date };
const cols: KapiTableColumn<Fila>[] = [{ key: "materia", label: "Materia" }];
const rows: Fila[] = [];

/** Sin argumentos de tipo: `K` se infiere de `keyField` y los ids son exactamente `number`. */
export const inferido = () => (
  <KapiTable
    columns={cols}
    rows={rows}
    keyField="idmesa"
    selectable
    onSelectedIdsChange={(ids: number[]) => void ids}
  />
);

/**
 * Con UN argumento de tipo, `K` cae al default: las claves identificables de `Fila`, o sea
 * `"idmesa" | "materia"`. Los ids son `string | number` —lo que un id puede ser— y ya NO la unión
 * de todos los campos, que es lo que arreglamos. Sigue siendo más ancho que `number`.
 */
export const conUnArgumento = () => (
  <KapiTable<Fila>
    columns={cols}
    rows={rows}
    keyField="idmesa"
    selectable
    onSelectedIdsChange={(ids: Array<string | number>) => void ids}
  />
);

/** Y con el default ancho, un estado `number[]` no entra: hay que escribir los dos argumentos. */
export const conUnArgumentoYEstadoAngosto = () => (
  <KapiTable<Fila>
    columns={cols}
    rows={rows}
    keyField="idmesa"
    selectable
    // @ts-expect-error `K` cayó al default: los ids son `string | number`, no `number`.
    onSelectedIdsChange={(ids: number[]) => void ids}
  />
);

/** Escribiendo los dos, vuelve a ser exacto. */
export const conLosDos = () => (
  <KapiTable<Fila, "idmesa">
    columns={cols}
    rows={rows}
    keyField="idmesa"
    selectable
    onSelectedIdsChange={(ids: number[]) => void ids}
  />
);

/** Una columna que no puede ser id ya no se acepta como `keyField`: antes compilaba. */
export const claveImposible = () => (
  // @ts-expect-error `cuando` es `Date`: un id va a la URL y entra en un `Set`, una fecha no.
  <KapiTable<Fila, "cuando"> columns={cols} rows={rows} keyField="cuando" />
);

describe("KapiTableKeyField", () => {
  it("deja fuera las claves que no pueden ser un id", () => {
    expectTypeOf<KapiTableKeyField<Fila>>().toEqualTypeOf<"idmesa" | "materia">();
  });

  it("las cuatro formas de arriba compilan como dice cada comentario", () => {
    // Las aserciones reales las hace `tsc` sobre este archivo; acá sólo se las ancla a un test
    // para que vitest no lo tome como una suite vacía, igual que los demás `*.types.test.tsx`.
    expectTypeOf(inferido).toBeFunction();
    expectTypeOf(conUnArgumento).toBeFunction();
    expectTypeOf(conUnArgumentoYEstadoAngosto).toBeFunction();
    expectTypeOf(conLosDos).toBeFunction();
    expectTypeOf(claveImposible).toBeFunction();
  });
});

/*
 * La salida de escape: un WRAPPER GENÉRICO.
 *
 * Es lo primero que hace cualquier app con un design system —fijar sus defaults una vez y envolver—
 * y con `keyField` no se podía: su tipo es un condicional sobre `T`, y con un `T` sin resolver
 * TypeScript no puede evaluarlo y rechaza hasta un `keyof T & string`. El componente quedaba
 * inenvolvible, que para una librería es un problema de uso, no de tipos.
 *
 * `getRowKey` no depende de ningún condicional, así que atraviesa el wrapper. Si esto dejara de
 * compilar, la librería volvió a ser inenvolvible.
 */
export const TablaDeLaApp = <T,>({
  rows: filas,
  columns,
  getRowKey
}: {
  rows: T[];
  columns: KapiTableColumn<T>[];
  getRowKey: (row: T) => string | number;
}) => <KapiTable<T> columns={columns} rows={filas} getRowKey={getRowKey} />;

/*
 * Y la contraparte, que es la prueba de que la salida hacía falta: el MISMO wrapper con `keyField`
 * no compila. Si este `@ts-expect-error` se volviera innecesario, es que `keyField` ya atraviesa un
 * `T` sin resolver y `getRowKey` dejó de ser necesario para este caso.
 */
export const WrapperConKeyField = <T,>({
  rows: filas,
  columns,
  keyField
}: {
  rows: T[];
  columns: KapiTableColumn<T>[];
  keyField: keyof T & string;
}) => (
  <KapiTable<T>
    columns={columns}
    rows={filas}
    // @ts-expect-error con `T` sin resolver, el condicional de `KapiTableKeyField<T>` no se evalúa
    keyField={keyField}
  />
);

/** Y se usa como cualquier otro componente, con la fila concreta. */
export const usoDelWrapper = () => <TablaDeLaApp rows={rows} columns={cols} getRowKey={(f) => f.idmesa} />;

describe("getRowKey", () => {
  it("acepta una fila cuyo id es opcional, donde `keyField` colapsa a `never`", () => {
    // Con todas las propiedades opcionales, `KapiTableKeyField<T>` da `never` —y está bien, porque
    // una clave vacía rompe la selección, la expansión y las keys de React—. Pero el consumidor sí
    // sabe derivar una clave estable, y eso es lo que esta prop le deja decir.
    type Borrador = { id?: number; texto?: string };
    expectTypeOf<KapiTableKeyField<Borrador>>().toEqualTypeOf<never>();
    // Derivada de los DATOS de la fila, nunca de su posición: `getRowKey` no recibe índice
    // justamente para que una clave posicional no sea escribible.
    const clave = (b: Borrador) => b.id ?? `borrador:${b.texto ?? ""}`;
    expectTypeOf(clave).toExtend<(row: Borrador) => string | number>();
  });
});
