import type { ReactNode } from "react";
import type { KapiTone } from "../tone";
import type { KapiRender } from "../renderSlot";
import { navBadgeView, type KapiNavBadgeValue } from "../navigation/navBadgeLogic";

export type KapiRailVariant = "labeled" | "compact";

/** Zona fija de un ítem: `start` arriba (bajo la marca), `end` abajo (sobre el footer). */
export type KapiRailPinned = "start" | "end";

/** Zonas del rail: las dos fijas más la del medio, que scrollea. */
export type KapiRailZone = KapiRailPinned | "scroll";

/** Ítem del rail. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiRailItem<Id extends string = string> = {
  id: Id;
  label: string;
  /**
   * Etiqueta corta para la barra inferior de celular, donde cada ítem tiene ~44px y una etiqueta
   * larga se corta con puntos suspensivos (`"Fundamentos"` → `"Funda…"`). Ahí reemplaza a `label`
   * del todo, también como nombre accesible, para que lo que se ve y lo que se dice coincidan (un
   * comando de voz usa lo que se ve). En escritorio y en el menú «Más» se usa `label`.
   */
  shortLabel?: string | undefined;
  /** Ícono (lucide-react), p. ej. `<Home size={21} strokeWidth={1.8} />`. */
  icon: ReactNode;
  /**
   * Si se pasa, el ítem es un enlace real (`<a>`) en vez de un botón; `onSelect` no se dispara (tampoco con `render`). Es un enlace
   * NATIVO: navega con carga completa de página (lo correcto para otro sistema). Para navegar dentro de una
   * SPA sin recargar, usa `render`. Con `render`, `href` se ignora.
   */
  href?: string | undefined;
  /**
   * El elemento que dibuja el ítem: el `<Link>` de tu router. Navega sin recargar la página. Las clases se
   * unen, los estilos se funden y los handlers corren los dos (primero el tuyo); la librería no le pone `href`.
   * `onSelect(id)` NO se llama: un enlace navega solo (igual que con `href`), así que no hay doble navegación si tu `onSelect` ya navega para los ítems que son botones.
   *
   *   { id: "altas", label: "Altas", icon: <Plus />, render: <Link to="/altas" /> }
   */
  render?: KapiRender | undefined;
  /** Marca el destino como otro sistema: agrega el ícono ↗ (sólo con `href` o `render`). */
  external?: boolean | undefined;
  /** Abrir el enlace en una pestaña nueva (sólo con `href` o `render`). */
  newTab?: boolean | undefined;
  /** Fija el ítem arriba (`start`) o abajo (`end`): no se mueve con el scroll. Sin valor, va a la zona del medio. */
  pinned?: KapiRailPinned | undefined;
  /** Aviso sobre el ícono: contador (0 no dibuja nada; tope "99+") o `"dot"` sin número. */
  badge?: KapiNavBadgeValue | undefined;
  /** Color del aviso, como `KapiBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiTone | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
};

/** Divisor entre grupos de ítems: `{ separator: true }` dentro de `items`. */
export type KapiRailSeparator = {
  separator: true;
  /** Opcional, sólo para estabilizar la `key` si el orden cambia. */
  id?: string | undefined;
  /** Zona del divisor, igual que en los ítems. */
  pinned?: KapiRailPinned | undefined;
};

export type KapiRailEntry<Id extends string = string> = KapiRailItem<Id> | KapiRailSeparator;

export const isRailSeparator = <Id extends string>(entry: KapiRailEntry<Id>): entry is KapiRailSeparator =>
  "separator" in entry && entry.separator === true;

/** Reparte las entradas en zona fija de arriba, zona que scrollea y zona fija de abajo (cada una en su orden). */
export const splitRailEntries = <Id extends string>(
  entries: readonly KapiRailEntry<Id>[]
): Record<KapiRailZone, KapiRailEntry<Id>[]> => {
  const zones: Record<KapiRailZone, KapiRailEntry<Id>[]> = { start: [], scroll: [], end: [] };
  for (const entry of entries) zones[entry.pinned ?? "scroll"].push(entry);
  return zones;
};

/** Clases del `<nav>`: `compact` agrega el modificador que angosta el rail. */
export const railClasses = ({
  variant = "labeled"
}: { variant?: KapiRailVariant | undefined } = {}): string =>
  ["kapi-rail", variant === "compact" && "kapi-rail--compact"].filter(Boolean).join(" ");

/** Clases de un ítem (botón o enlace). */
export const railItemClasses = ({
  active = false,
  link = false
}: { active?: boolean | undefined; link?: boolean | undefined } = {}): string =>
  ["kapi-rail__item", active && "kapi-rail__item--on", link && "kapi-rail__item--link"]
    .filter(Boolean)
    .join(" ");

/** a11y: sólo `compact` muestra tooltip; en `labeled` la etiqueta ya es visible (sería redundante). */
export const railShowsTooltip = (variant: KapiRailVariant = "labeled"): boolean => variant === "compact";

/** Medidas (px) con las que se decide cuántos ítems de la zona del medio entran en la barra inferior. */
export type RailFit = {
  /** Ancho útil de la zona del medio (sin su padding). */
  available: number;
  /** Ancho mínimo de un ítem (el piso táctil). */
  itemWidth: number;
  /** Separación entre ítems. */
  gap: number;
  /** Cantidad de ítems (sin contar divisores) de la zona. */
  count: number;
  /** Ancho que ya ocupan los divisores de la zona, con su separación. Default 0. */
  reserved?: number | undefined;
  /**
   * Tope de ítems a la vista antes del «Más» (sin tope si falta). Con `max + 1` ítems o menos van todos
   * (no tiene sentido un «Más» que guarde uno solo); con más, se ven `max` y el «Más».
   */
  max?: number | undefined;
};

/** Ítems de la zona del medio que muestra, como máximo, la barra inferior del celular (más el «Más»). */
export const RAIL_BOTTOM_BAR_MAX = 4;

/** Medidas (px) para decidir cuántos ítems del medio se ven con su etiqueta entera, en una línea. */
export type RailFitWidths = {
  /** Ancho útil de la zona del medio (sin su padding). */
  available: number;
  /** Separación entre ítems. */
  gap: number;
  /** Ancho natural de cada ítem, en orden: su etiqueta sin cortar más el relleno (nunca menos que el piso táctil). */
  widths: readonly number[];
  /** Ancho natural del «Más». */
  moreWidth: number;
  /** Ancho que ya ocupan los divisores de la zona, con su separación. Default 0. */
  reserved?: number | undefined;
  /** Tope de ítems a la vista antes del «Más» (ver `RailFit.max`). */
  max?: number | undefined;
  /** Índice del ítem activo: si queda después del corte, sube al último lugar y se cuenta SU ancho. */
  activeIndex?: number | undefined;
};

const railCap = (total: number, max: number | undefined): number =>
  max === undefined || !Number.isFinite(max) || total <= Math.max(1, max) + 1 ? total : Math.max(1, max);

/**
 * Cuántos ítems de la zona del medio se ven en la barra inferior. Una etiqueta nunca se parte: si las de los
 * ítems a la vista no entran enteras en una línea, se ven MENOS ítems y el resto va al «Más». Prueba de más a
 * menos ítems (hasta el tope `max`), con el activo en el último lugar si le tocaba quedar afuera. Si ni un
 * ítem entra entero queda uno, que el CSS corta con puntos suspensivos. Una medida inválida (sin layout) no
 * esconde por ancho: mejor mostrar todo que esconder a ciegas; el tope igual se aplica, porque no depende de
 * medir.
 */
export const railVisibleByWidths = ({
  available,
  gap,
  widths,
  moreWidth,
  reserved = 0,
  max,
  activeIndex
}: RailFitWidths): number => {
  const total = widths.length;
  const cap = railCap(total, max);
  const measured =
    [available, gap, moreWidth, reserved].every(Number.isFinite) &&
    available > 0 &&
    widths.every((w) => Number.isFinite(w) && w > 0);
  if (!measured || total === 0) return cap;
  const need = (k: number, withMore: boolean): number => {
    const promoted = activeIndex !== undefined && activeIndex >= k && activeIndex < total && k > 0;
    const picked = promoted ? [...widths.slice(0, k - 1), widths[activeIndex]!] : widths.slice(0, k);
    const sum = picked.reduce((acc, w) => acc + w, 0);
    const slots = picked.length + (withMore ? 1 : 0);
    return sum + (withMore ? moreWidth : 0) + Math.max(0, slots - 1) * gap + reserved;
  };
  if (cap === total && need(total, false) <= available) return total;
  for (let k = Math.min(cap, total - 1); k >= 1; k -= 1) if (need(k, true) <= available) return k;
  return 1;
};

/**
 * La misma cuenta con todos los ítems del mismo ancho (el piso táctil): cuántos se ven y cuántos van al «Más».
 */
export const railOverflowCounts = ({
  available,
  itemWidth,
  gap,
  count,
  reserved = 0,
  max
}: RailFit): { visible: number; hidden: number } => {
  const total = Math.max(0, count);
  const visible = railVisibleByWidths({
    available,
    gap,
    widths: Array.from({ length: total }, () => itemWidth),
    moreWidth: itemWidth,
    reserved,
    max
  });
  return { visible, hidden: total - visible };
};

/**
 * Parte las entradas de la zona del medio en las que se ven (las primeras `visible` y los divisores que las
 * separan) y los ítems escondidos. Los divisores que quedarían colgando antes del «Más» se descartan.
 *
 * Con `activeId`, el activo nunca queda escondido: si cayó después del corte, toma el último lugar a la
 * vista y el ítem que lo ocupaba pasa al menú. Dónde estás tiene que verse en la barra, no adivinarse
 * abriendo el «Más».
 */
export const splitRailOverflow = <Id extends string>(
  entries: readonly KapiRailEntry<Id>[],
  visible: number,
  activeId?: Id | undefined
): { shown: readonly KapiRailEntry<Id>[]; hidden: KapiRailItem<Id>[] } => {
  const limit = Math.max(0, visible);
  const items = entries.filter((entry): entry is KapiRailItem<Id> => !isRailSeparator(entry));
  const activeAt = activeId === undefined ? -1 : items.findIndex((item) => item.id === activeId);
  if (limit > 0 && activeAt >= limit) {
    const active = items[activeAt]!;
    const rest = splitRailOverflow(
      entries.filter((entry) => entry !== active),
      limit - 1
    );
    return { shown: [...rest.shown, active], hidden: rest.hidden };
  }
  const shown: KapiRailEntry<Id>[] = [];
  const hidden: KapiRailItem<Id>[] = [];
  let seen = 0;
  for (const entry of entries) {
    if (isRailSeparator(entry)) {
      if (seen < limit) shown.push(entry);
    } else if (seen < limit) {
      shown.push(entry);
      seen += 1;
    } else {
      hidden.push(entry);
      seen += 1;
    }
  }
  if (hidden.length === 0) return { shown: entries, hidden };
  while (shown.length > 0 && isRailSeparator(shown[shown.length - 1]!)) shown.pop();
  return { shown, hidden };
};

/**
 * Estado del «Más»: qué ítem activo esconde y cuál de los escondidos pide atención (el primero con aviso).
 *
 * `current` devuelve el ítem, no un booleano, porque su etiqueta hace falta para el nombre accesible del
 * disparador: sin eso, «estás acá» queda dicho sólo con una clase CSS y un lector de pantalla no lo oye.
 */
export const railOverflowState = <Id extends string>(
  hidden: KapiRailItem<Id>[],
  activeId: Id | undefined
): { current: KapiRailItem<Id> | undefined; notice: KapiRailItem<Id> | undefined } => ({
  current: activeId === undefined ? undefined : hidden.find((item) => item.id === activeId),
  notice: hidden.find((item) => navBadgeView(item.badge) !== null)
});
