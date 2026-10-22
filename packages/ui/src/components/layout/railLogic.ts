import type { ReactNode } from "react";
import type { CapyBadgeVariant } from "../display/CapyBadge";
import type { CapyNavBadgeValue } from "../navigation/navBadgeLogic";

export type CapyRailVariant = "labeled" | "compact";

/** Zona fija de un ítem: `start` arriba (bajo la marca), `end` abajo (sobre el footer). */
export type CapyRailPinned = "start" | "end";

/** Zonas del rail: las dos fijas más la del medio, que scrollea. */
export type CapyRailZone = CapyRailPinned | "scroll";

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
  /** Fija el ítem arriba (`start`) o abajo (`end`): no se mueve con el scroll. Sin valor, va a la zona del medio. */
  pinned?: CapyRailPinned | undefined;
  /** Aviso sobre el ícono: contador (0 no dibuja nada; tope "99+") o `"dot"` sin número. */
  badge?: CapyNavBadgeValue | undefined;
  /** Color del aviso, como `CapyBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: CapyBadgeVariant | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
};

/** Divisor entre grupos de ítems: `{ separator: true }` dentro de `items`. */
export type CapyRailSeparator = {
  separator: true;
  /** Opcional, sólo para estabilizar la `key` si el orden cambia. */
  id?: string;
  /** Zona del divisor, igual que en los ítems. */
  pinned?: CapyRailPinned | undefined;
};

export type CapyRailEntry<Id extends string = string> = CapyRailItem<Id> | CapyRailSeparator;

export const isRailSeparator = <Id extends string>(entry: CapyRailEntry<Id>): entry is CapyRailSeparator =>
  "separator" in entry && entry.separator === true;

/** Reparte las entradas en zona fija de arriba, zona que scrollea y zona fija de abajo (cada una en su orden). */
export const splitRailEntries = <Id extends string>(
  entries: CapyRailEntry<Id>[]
): Record<CapyRailZone, CapyRailEntry<Id>[]> => {
  const zones: Record<CapyRailZone, CapyRailEntry<Id>[]> = { start: [], scroll: [], end: [] };
  for (const entry of entries) zones[entry.pinned ?? "scroll"].push(entry);
  return zones;
};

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
