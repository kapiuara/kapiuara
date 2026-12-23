// Qué se dibuja de una pregunta: qué lados tienen detalle y cómo se emparejan. No calcula ningún
// porcentaje ni promedio: sólo ordena lo que llegó.
import type {
  KapiMatrixResultRow,
  KapiRankingResultItem,
  KapiResultDetail,
  KapiResultOption,
  KapiResultQuestion
} from "./types";

/** Un lado de la comparación: el total o el corte. */
export type ResultSideId = "total" | "cut";

/** Algo de un lado, con el nombre del lado. */
export type Sided<T> = { side: ResultSideId; label: string; data: T };

export type PresentDetail = Exclude<KapiResultDetail, { kind: "absent" }>;
export type DetailOf<K extends PresentDetail["kind"]> = Extract<PresentDetail, { kind: K }>;

/** Los lados que hay, en orden: el total y, con un filtro, el corte. */
export const resultSides = (
  question: KapiResultQuestion,
  labels: Record<ResultSideId, string>
): Sided<KapiResultDetail>[] => [
  { side: "total", label: labels.total, data: question.total },
  ...(question.cut === null ? [] : [{ side: "cut" as const, label: labels.cut, data: question.cut }])
];

/** Los lados con detalle de un tipo. */
export const sidesOfKind = <K extends PresentDetail["kind"]>(
  sides: readonly Sided<KapiResultDetail>[],
  kind: K
): Sided<DetailOf<K>>[] => sides.filter((side): side is Sided<DetailOf<K>> => side.data.kind === kind);

/** Los tipos que hay para dibujar, sin repetir. Es uno solo, salvo que los lados no coincidan. */
export const presentKinds = (sides: readonly Sided<KapiResultDetail>[]): PresentDetail["kind"][] => [
  ...new Set(sides.flatMap(({ data }) => (data.kind === "absent" ? [] : [data.kind])))
];

/**
 * Los mensajes de los lados sin detalle. Si los dos dicen lo mismo va uno solo y sin lado: el motivo
 * es de la pregunta.
 */
export const absentMessages = (
  sides: readonly Sided<KapiResultDetail>[]
): { side: ResultSideId; label: string | undefined; message: string }[] => {
  const all = sides.flatMap(({ side, label, data }) =>
    data.kind === "absent"
      ? [{ side, label: sides.length > 1 ? label : undefined, message: data.message }]
      : []
  );
  const [first, second] = all;
  return first !== undefined && first.message === second?.message ? [{ ...first, label: undefined }] : all;
};

/** Un ítem con lo que cada lado trae de él; `undefined` si ese lado no lo trae. */
export type PairedItem<T> = { id: string; label: string; values: (T | undefined)[] };

/** Empareja por id lo que trae cada lado, en el orden del primero; lo que sólo trae otro va al final. */
export const pairById = <T extends { id: string; label: string }>(
  sides: readonly (readonly T[])[]
): PairedItem<T>[] => {
  const labels = new Map<string, string>();
  for (const item of sides.flat()) if (!labels.has(item.id)) labels.set(item.id, item.label);
  const maps = sides.map((items) => new Map(items.map((item) => [item.id, item])));
  return [...labels].map(([id, label]) => ({ id, label, values: maps.map((map) => map.get(id)) }));
};

/** Un ítem visto desde un lado: una fila de tabla. `value` falta si ese lado no lo trae. */
export type SideLine<T> = { id: string; label: string; side: string; value: T | undefined };

/** Lo emparejado, abierto en una fila por lado: los dos lados de un ítem quedan seguidos. */
export const linesBySide = <T>(
  items: readonly PairedItem<T>[],
  sides: readonly { side: ResultSideId; label: string }[]
): SideLine<T>[] =>
  items.flatMap(({ id, label, values }) =>
    sides.map((side, i) => ({ id: `${side.side}:${id}`, label, side: side.label, value: values[i] }))
  );

/** Una fila de la matriz en un lado. */
export type MatrixLine = { id: string; label: string; side: string; row: KapiMatrixResultRow };

export type MatrixShape = {
  /** Las columnas, sin repetir. */
  columns: { id: string; label: string }[];
  /** Cada fila con sus lados seguidos, para compararlos de un vistazo. */
  lines: MatrixLine[];
  /** Si cada fila se puede dibujar como una sola barra partida en columnas. */
  stackable: boolean;
  /**
   * Si las columnas son los puntos de una escala: llegan con promedio, que sólo existe si están en
   * orden. Entonces los colores muestran ese orden.
   */
  ordered: boolean;
};

/** Cuántas series de color distinto admite `KapiBarChart`; las que sobran no las dibuja. */
const MAX_SERIES = 8;
/** Los porcentajes redondeados de una fila pueden sumar un poco más de 100. */
const ROUNDING_SLACK = 1;

const percentageSum = (options: readonly KapiResultOption[]): number =>
  options.reduce((sum, option) => sum + option.percentage, 0);

export const matrixShape = (sides: readonly Sided<DetailOf<"matrix">>[]): MatrixShape => {
  const lines = pairById(sides.map(({ data }) => data.rows)).flatMap(({ id, label, values }) =>
    values.flatMap((row, i) => {
      const side = sides[i];
      return row === undefined || side === undefined
        ? []
        : [{ id: `${side.side}:${id}`, label, side: side.label, row }];
    })
  );
  const columns = pairById(lines.map(({ row }) => row.options)).map(({ id, label }) => ({ id, label }));
  return {
    columns,
    lines,
    // Una matriz de opción múltiple suma más de 100 por fila: apilada no se entendería.
    stackable:
      columns.length <= MAX_SERIES &&
      lines.every(({ row }) => percentageSum(row.options) <= 100 + ROUNDING_SLACK),
    ordered: lines.some(({ row }) => row.averageText !== undefined)
  };
};

/**
 * El largo de un tramo de una barra apilada. Es geometría, no un dato a la vista: si el redondeo hace
 * que la fila pase de 100, se ajusta, porque un tramo que empieza después del final no se dibuja.
 */
export const stackedLength = (option: KapiResultOption, row: KapiMatrixResultRow): number =>
  (option.percentage / Math.max(100, percentageSum(row.options))) * 100;

/** Una opción de un orden en un lado. */
export type RankingLine = SideLine<KapiRankingResultItem>;

/** Cuántos valores distintos de un número o una fecha se ven antes de «Mostrar más». */
export const INITIAL_VALUES = 12;

/** Cuántos textos o valores suma cada «Mostrar más». */
export const SHOW_STEP = 50;

/** Cuántos se ven después de tocar el botón: más, o la lista corta si ya estaban todos. */
export const nextShown = (shown: number, received: number, initial: number): number =>
  shown >= received ? initial : Math.min(received, shown + SHOW_STEP);
