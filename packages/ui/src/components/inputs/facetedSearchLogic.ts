import { normalizeFilterText } from "../data/tableLogic";

/** `list` abre sus opciones; `date` pide una fecha; `flag` se aplica directo. */
export type CapyFacetKind = "list" | "date" | "flag";

export type CapyFacetOption = { value: string; label: string };

export type CapyFacet = {
  key: string;
  label: string;
  kind: CapyFacetKind;
  /** Opciones de una faceta `list`. */
  options?: ReadonlyArray<CapyFacetOption> | undefined;
  /** Recibe el valor elegido: el `value` de la opción, la fecha como `yyyy-mm-dd`, o `"true"` (flag). */
  apply: (value: string) => void;
};

/** Filtro activo que la barra muestra como chip removible. */
export type CapyFacetChip = { key: string; label: string; onRemove: () => void };

export type CapyFacetMenuItem =
  | { type: "text"; text: string }
  | { type: "facet"; facet: CapyFacet }
  | { type: "option"; option: CapyFacetOption };

const matches = (label: string, query: string) => !query || normalizeFilterText(label).includes(query);

/**
 * Ítems del desplegable. Sin faceta pendiente: "buscar el texto" (si hay) y las facetas que coinciden.
 * Con una faceta `list` pendiente: sus opciones que coinciden. Con una `date`: nada (decide el calendario).
 */
export function facetMenuItems(
  facets: ReadonlyArray<CapyFacet>,
  pending: CapyFacet | null,
  input: string
): CapyFacetMenuItem[] {
  const query = normalizeFilterText(input);
  if (pending) {
    if (pending.kind !== "list") return [];
    return (pending.options ?? [])
      .filter((option) => matches(option.label, query))
      .map((option) => ({ type: "option", option }));
  }
  const text = input.trim();
  const items: CapyFacetMenuItem[] = text ? [{ type: "text", text }] : [];
  for (const facet of facets) if (matches(facet.label, query)) items.push({ type: "facet", facet });
  return items;
}

/** Mueve el ítem activo con vuelta; desde `-1` entra por el extremo según la dirección. */
export const moveActive = (index: number, count: number, delta: 1 | -1): number => {
  if (count === 0) return -1;
  if (index < 0) return delta > 0 ? 0 : count - 1;
  return (index + delta + count) % count;
};

export type CapyFacetKeyAction =
  "next" | "prev" | "select" | "text" | "cancel" | "close" | "dropPending" | "removeLast";

/** Qué hace una tecla en el input de la barra. `null` = dejar que el input la maneje. */
export function facetKeyAction(
  key: string,
  s: { input: string; pending: boolean; active: number; open: boolean; chips: number }
): CapyFacetKeyAction | null {
  switch (key) {
    case "ArrowDown":
      return "next";
    case "ArrowUp":
      return "prev";
    case "Enter":
      if (s.open && s.active >= 0) return "select";
      return !s.pending && s.input.trim() ? "text" : null;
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
