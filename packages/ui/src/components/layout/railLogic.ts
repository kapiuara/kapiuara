import type { ReactNode } from "react";
import type { KapiuaraBadgeVariant } from "../display/KapiuaraBadge";
import type { KapiuaraNavBadgeValue } from "../navigation/navBadgeLogic";

export type KapiuaraRailVariant = "labeled" | "compact";

/** Zona fija de un ítem: `start` arriba (bajo la marca), `end` abajo (sobre el footer). */
export type KapiuaraRailPinned = "start" | "end";

/** Zonas del rail: las dos fijas más la del medio, que scrollea. */
export type KapiuaraRailZone = KapiuaraRailPinned | "scroll";

/** Ítem del rail. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiuaraRailItem<Id extends string = string> = {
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
  pinned?: KapiuaraRailPinned | undefined;
  /** Aviso sobre el ícono: contador (0 no dibuja nada; tope "99+") o `"dot"` sin número. */
  badge?: KapiuaraNavBadgeValue | undefined;
  /** Color del aviso, como `KapiuaraBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiuaraBadgeVariant | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
};

/** Divisor entre grupos de ítems: `{ separator: true }` dentro de `items`. */
export type KapiuaraRailSeparator = {
  separator: true;
  /** Opcional, sólo para estabilizar la `key` si el orden cambia. */
  id?: string;
  /** Zona del divisor, igual que en los ítems. */
  pinned?: KapiuaraRailPinned | undefined;
};

export type KapiuaraRailEntry<Id extends string = string> = KapiuaraRailItem<Id> | KapiuaraRailSeparator;

export const isRailSeparator = <Id extends string>(
  entry: KapiuaraRailEntry<Id>
): entry is KapiuaraRailSeparator => "separator" in entry && entry.separator === true;

/** Reparte las entradas en zona fija de arriba, zona que scrollea y zona fija de abajo (cada una en su orden). */
export const splitRailEntries = <Id extends string>(
  entries: KapiuaraRailEntry<Id>[]
): Record<KapiuaraRailZone, KapiuaraRailEntry<Id>[]> => {
  const zones: Record<KapiuaraRailZone, KapiuaraRailEntry<Id>[]> = { start: [], scroll: [], end: [] };
  for (const entry of entries) zones[entry.pinned ?? "scroll"].push(entry);
  return zones;
};

/** Clases del `<nav>`: `compact` agrega el modificador que angosta el rail. */
export const railClasses = ({ variant = "labeled" }: { variant?: KapiuaraRailVariant } = {}): string =>
  ["kapiuara-rail", variant === "compact" && "kapiuara-rail--compact"].filter(Boolean).join(" ");

/** Clases de un ítem (botón o enlace). */
export const railItemClasses = ({
  active = false,
  link = false
}: { active?: boolean; link?: boolean } = {}): string =>
  ["kapiuara-rail__item", active && "kapiuara-rail__item--on", link && "kapiuara-rail__item--link"]
    .filter(Boolean)
    .join(" ");

/** a11y: sólo `compact` muestra tooltip; en `labeled` la etiqueta ya es visible (sería redundante). */
export const railShowsTooltip = (variant: KapiuaraRailVariant = "labeled"): boolean => variant === "compact";
