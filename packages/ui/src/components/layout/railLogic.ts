import type { ReactNode } from "react";

export type CapyRailVariant = "labeled" | "compact";

/** Ítem del rail. `Id` acota los ids (p. ej. una unión de literales). */
export type CapyRailItem<Id extends string = string> = {
  id: Id;
  label: string;
  /** Ícono (lucide-react), p. ej. `<Home size={21} strokeWidth={1.8} />`. */
  icon: ReactNode;
  /** Si se pasa, el ítem es un enlace real (`<a>`) en vez de un botón; `onSelect` no se dispara. */
  href?: string;
  /** Marca el destino como otro sistema: agrega el ícono ↗ (sólo con `href`). */
  external?: boolean;
  /** Abrir el enlace en una pestaña nueva (sólo con `href`). */
  newTab?: boolean;
};

/** Divisor entre grupos de ítems: `{ separator: true }` dentro de `items`. */
export type CapyRailSeparator = {
  separator: true;
  /** Opcional, sólo para estabilizar la `key` si el orden cambia. */
  id?: string;
};

export type CapyRailEntry<Id extends string = string> = CapyRailItem<Id> | CapyRailSeparator;

export const isRailSeparator = <Id extends string>(entry: CapyRailEntry<Id>): entry is CapyRailSeparator =>
  "separator" in entry && entry.separator === true;

/** Clases del `<nav>`: `compact` agrega el modificador que angosta el rail. */
export const railClasses = ({ variant = "labeled" }: { variant?: CapyRailVariant } = {}): string =>
  ["capy-rail", variant === "compact" && "capy-rail--compact"].filter(Boolean).join(" ");

/** Clases de un ítem (botón o enlace). */
export const railItemClasses = ({
  active = false,
  link = false
}: { active?: boolean; link?: boolean } = {}): string =>
  ["capy-rail__item", active && "capy-rail__item--on", link && "capy-rail__item--link"]
    .filter(Boolean)
    .join(" ");

/** a11y: sólo `compact` muestra tooltip; en `labeled` la etiqueta ya es visible (sería redundante). */
export const railShowsTooltip = (variant: CapyRailVariant = "labeled"): boolean => variant === "compact";
