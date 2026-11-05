import { normalizeFilterText } from "../data/tableLogic";

/**
 * `list` abre sus opciones; `text` recibe texto libre sobre ese campo; `date` pide una fecha; `dateRange`
 * pide un rango (desde/hasta) en un solo calendario; `flag` se aplica directo.
 */
export type KapiFacetKind = "list" | "text" | "date" | "dateRange" | "flag";

/** Comparación que se aplica al valor de una faceta. `eq` es la de siempre. */
export type KapiFacetOperator =
  "eq" | "ne" | "contains" | "startsWith" | "endsWith" | "gt" | "gte" | "lt" | "lte";

export type KapiFacetOption = {
  value: string;
  label: string;
  /** Cuántos resultados tiene la opción; se muestra a la derecha y se lee ("Pendiente, 4"). */
  count?: number | undefined;
};

export type KapiFacet = {
  key: string;
  label: string;
  kind: KapiFacetKind;
  /** Opciones de una faceta `list`, cuando se conocen de antemano. */
  options?: ReadonlyArray<KapiFacetOption> | undefined;
  /**
   * Carga de opciones según lo tipeado, para una faceta `list` cuyos valores vive en el servidor.
   * REEMPLAZA al filtro local: lo que devuelve se muestra tal cual, porque el que filtró fue el
   * servidor. Se aborta con `signal` cuando cambia el texto o empieza otro pedido, al cerrar el menú o al desmontar.
   */
  loadOptions?:
    | ((query: string, context: { signal: AbortSignal }) => Promise<ReadonlyArray<KapiFacetOption>>)
    | undefined;
  /**
   * Comparaciones que el usuario puede elegir antes del valor. Ausente o vacío equivale a `["eq"]`:
   * no hay paso extra. Con una sola no se pregunta; con dos o más, el menú ofrece el paso.
   */
  operators?: ReadonlyArray<KapiFacetOperator> | undefined;
  /**
   * Recibe el valor elegido (el `value` de la opción, el texto tipeado en una faceta `text`, la fecha como `yyyy-mm-dd`, el rango como
   * `yyyy-mm-dd/yyyy-mm-dd` (ver `parseDateRangeValue`) o `"true"` (flag)) y la comparación elegida
   * (`"eq"` si la faceta no declara `operators`).
   */
  apply: (value: string, operator: KapiFacetOperator) => void;
};

/** Operadores de la faceta: los declarados si hay al menos uno, si no `["eq"]`. */
export const facetOperators = (facet: Pick<KapiFacet, "operators">): ReadonlyArray<KapiFacetOperator> =>
  facet.operators && facet.operators.length > 0 ? facet.operators : ["eq"];

/** Filtro activo que la barra muestra como chip removible. */
export type KapiFacetChip = {
  key: string;
  label: string;
  /** Valor elegido de la faceta: el chip dice `label: value`. Sin valor (o vacío) dice sólo `label`. */
  value?: string | undefined;
  /** Comparación del filtro: el chip la dice ("Fecha mayor que: …"). Sin ella, o con `eq`, no dice nada. */
  operator?: KapiFacetOperator | undefined;
  onRemove: () => void;
};

/**
 * Texto del chip: `label: value` cuando hay valor, `label` solo cuando no. Un valor vacío o de puros
 * espacios cuenta como ausente, para no dibujar un "Estado: " colgado. Con un operador que no es `eq`
 * suma su texto: `label operatorText: value`. La función es pura: recibe el texto del operador ya
 * resuelto (traducido), no lo traduce. Lo usan el texto visible y el nombre accesible del botón de
 * quitar, así dos chips de la misma faceta no suenan idénticos.
 */
export const facetChipText = (
  chip: Pick<KapiFacetChip, "label" | "value" | "operator">,
  operatorText?: string | undefined
): string => {
  const head =
    chip.operator && chip.operator !== "eq" && operatorText ? `${chip.label} ${operatorText}` : chip.label;
  return chip.value !== undefined && chip.value.trim() !== "" ? `${head}: ${chip.value}` : head;
};

export type KapiFacetMenuItem =
  | { type: "text"; text: string }
  | { type: "facet"; facet: KapiFacet }
  | { type: "option"; option: KapiFacetOption }
  | { type: "operator"; operator: KapiFacetOperator; facet: KapiFacet };

const matches = (label: string, query: string) => !query || normalizeFilterText(label).includes(query);

/**
 * Ítems del desplegable. Sin faceta pendiente: "buscar el texto" (si hay) y las facetas que coinciden.
 * Con una faceta `list` pendiente: sus opciones que coinciden. Con una `text`: "buscar el texto" (si hay),
 * que se aplica a esa faceta. Con una `date` o `dateRange`: nada (decide el calendario). Con una faceta pendiente de dos o más operadores y ninguno elegido (`operator` ausente o
 * `null`): los operadores a elegir, antes que cualquier valor.
 */
export function facetMenuItems(
  facets: ReadonlyArray<KapiFacet>,
  pending: KapiFacet | null,
  input: string,
  /** Opciones ya cargadas para la faceta pendiente. Si vienen, NO se filtran de nuevo: filtró el servidor. */
  loaded?: ReadonlyArray<KapiFacetOption> | undefined,
  /** Operador ya elegido para la faceta pendiente; sin él, y con 2 o más, el menú pide elegirlo. */
  operator?: KapiFacetOperator | null | undefined
): KapiFacetMenuItem[] {
  const query = normalizeFilterText(input);
  if (pending) {
    const operators = facetOperators(pending);
    if (operators.length >= 2 && !operator) {
      return operators.map((op) => ({ type: "operator", operator: op, facet: pending }));
    }
    if (pending.kind === "text") {
      const typed = input.trim();
      return typed ? [{ type: "text", text: typed }] : [];
    }
    if (pending.kind !== "list") return [];
    if (loaded) return loaded.map((option) => ({ type: "option", option }));
    return (pending.options ?? [])
      .filter((option) => matches(option.label, query))
      .map((option) => ({ type: "option", option }));
  }
  const text = input.trim();
  const items: KapiFacetMenuItem[] = text ? [{ type: "text", text }] : [];
  for (const facet of facets) if (matches(facet.label, query)) items.push({ type: "facet", facet });
  return items;
}

/** Mueve el ítem activo con vuelta; desde `-1` entra por el extremo según la dirección. */
export const moveActive = (index: number, count: number, delta: 1 | -1): number => {
  if (count === 0) return -1;
  if (index < 0) return delta > 0 ? 0 : count - 1;
  return (index + delta + count) % count;
};

export type KapiFacetKeyAction =
  "next" | "prev" | "select" | "text" | "cancel" | "close" | "dropPending" | "removeLast";

/** Qué hace una tecla en el input de la barra. `null` = dejar que el input la maneje. */
export function facetKeyAction(
  key: string,
  s: {
    input: string;
    pending: boolean;
    /** La faceta pendiente es de texto y ya tiene su operador: Enter aplica el texto en vez de ignorarlo. */
    pendingText?: boolean | undefined;
    active: number;
    open: boolean;
    chips: number;
  }
): KapiFacetKeyAction | null {
  switch (key) {
    case "ArrowDown":
      return "next";
    case "ArrowUp":
      return "prev";
    case "Enter":
      if (s.open && s.active >= 0) return "select";
      return (!s.pending || s.pendingText) && s.input.trim() ? "text" : null;
    case "Escape":
      return s.pending ? "cancel" : s.open ? "close" : null;
    case "Backspace":
      if (s.input !== "") return null;
      return s.pending ? "dropPending" : s.chips > 0 ? "removeLast" : null;
    default:
      return null;
  }
}

/** Fecha local como `yyyy-mm-dd` (el valor que recibe el `apply` de una faceta `date`). */
export const toDateValue = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Rango local como `yyyy-mm-dd/yyyy-mm-dd` (intervalo ISO 8601: el valor que recibe una faceta `dateRange`). */
export const toDateRangeValue = (from: Date, to: Date): string => `${toDateValue(from)}/${toDateValue(to)}`;

/** Separa el valor de una faceta `dateRange` en `{ from, to }` (`yyyy-mm-dd`); `null` si no tiene esa forma. */
export const parseDateRangeValue = (value: string): { from: string; to: string } | null => {
  const match = /^(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})$/.exec(value);
  return match ? { from: match[1] as string, to: match[2] as string } : null;
};

/** Nombre accesible de una opción: con `count`, "Pendiente, 4". */
export const facetOptionName = (option: KapiFacetOption): string =>
  option.count === undefined ? option.label : `${option.label}, ${option.count}`;

/** ¿El valor de la faceta se elige en un calendario (fecha o rango) en vez del desplegable? */
export const isDateFacet = (facet: KapiFacet | null): boolean =>
  facet?.kind === "date" || facet?.kind === "dateRange";
