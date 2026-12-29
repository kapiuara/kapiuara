import type { HTMLAttributes, ReactNode, Ref } from "react";
import { KapiIconTile, type KapiIconTileSize, type KapiIconTileTone } from "./KapiIconTile";
import { statClasses, statIconTone, type KapiStatTone } from "./statLogic";
import { useToneLook } from "../../hooks/useToneFamilies";
import { isFamilyTone, type KapiFamilyTone } from "../tone";
import { renderSlot, type KapiRender, type SlotProps } from "../renderSlot";
import "./KapiStat.css";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { STAT_SLOTS } from "./statSlots";

/** Partes de `KapiStat` que acepta `classNames` (`root`, `label`, `body`, `value`, `note`). */
export type KapiStatClassNames = KapiClassNames<"stat">;

export type KapiStatProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz (con `href` o `render`, al elemento que se dibuja). */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Rótulo en versalitas (ej. "Inscriptos"). */
  label: ReactNode;
  /** Valor principal, en grande (número, monto…). */
  value: ReactNode;
  /** Línea secundaria bajo el valor (variación, período…). */
  note?: ReactNode;
  /**
   * El dato está en camino: el rótulo queda y el valor (y la nota, si hay) se ven en gris, con el mismo alto.
   * @default false
   */
  loading?: boolean | undefined;
  /** Color del valor/nota según el significado (success = bien, danger = alerta…). */
  tone?: KapiStatTone | KapiFamilyTone | undefined;
  /** Ícono (lucide) en un `KapiIconTile` a la izquierda del contenido. Decorativo. */
  icon?: ReactNode;
  /** Tono del tile. Por defecto sigue a `tone` (y `primary` si `tone` es neutral). */
  iconTone?: KapiIconTileTone | undefined;
  /** Tile suave (fondo `*-bg`, ícono del tono) en vez de relleno sólido. */
  iconSoft?: boolean | undefined;
  /** Tamaño del tile (default `sm`). */
  iconSize?: KapiIconTileSize | undefined;
  /** Clases por parte (`root`, `label`, `body`, `value`, `note`). Se suman a las propias. */
  classNames?: KapiStatClassNames | undefined;
  /**
   * Destino: la tarjeta entera se dibuja como un enlace nativo (`<a href>`), con el anillo de foco
   * del sistema, la sombra de hover y el color de texto de la tarjeta (no el de los links). Para el
   * `<Link>` del router, `render`.
   */
  href?: string | undefined;
  /**
   * Dibuja OTRO elemento con las clases y el contenido de la tarjeta, como en `KapiCard`: el `<Link>`
   * del router (`render={<Link to="/inscriptos" />}`), un `<a>` o un `<section>`. Se suman
   * `className`, `style`, los handlers (primero los del elemento) y el resto del passthrough. Gana
   * sobre `href`. Una tarjeta enlace no lleva controles adentro (un enlace no puede contener otro).
   */
  render?: KapiRender | undefined;
};

/** Tarjeta de KPI. Agrupalas en un `.kapi-statgrid` para una fila responsive. */
export function KapiStat({
  label,
  value,
  note,
  loading = false,
  tone = "neutral",
  icon,
  iconTone,
  iconSoft = false,
  iconSize = "sm",
  className,
  classNames,
  style,
  href,
  render,
  ref,
  ...rest
}: KapiStatProps) {
  // Una familia registrada llega como variables locales; una sin registrar avisa y cae al default.
  const family = useToneLook("KapiStat", tone);
  const hasIcon = icon != null;
  /*
   * El tono del tile de adentro, en UNA decisión.
   *
   * Con una familia propia y sin `iconTone`, el tile hereda la familia (el mosaico es lo que lleva
   * el color de la marca). Si no, manda `statIconTone`, que sólo entiende tonos de la librería, así
   * que una familia nunca llega hasta ahí.
   */
  const tonoDelTile = isFamilyTone(tone) ? (iconTone ?? tone) : statIconTone(tone, iconTone);
  const content = (
    <>
      <div {...slot(STAT_SLOTS, "label", classNames, "kapi-ct")}>{label}</div>
      <div {...slot(STAT_SLOTS, "value", classNames)}>
        {loading ? <KapiSkeleton inline width="4ch" height="0.8em" radius={6} /> : value}
      </div>
      {note != null && (
        <div {...slot(STAT_SLOTS, "note", classNames, "kapi-muted")}>
          {loading ? <KapiSkeleton inline width="60%" height="0.8em" radius={6} /> : note}
        </div>
      )}
    </>
  );
  const body = hasIcon ? (
    <>
      <KapiIconTile icon={icon} tone={tonoDelTile} soft={iconSoft} size={iconSize} />
      <div {...slot(STAT_SLOTS, "body", classNames)}>{content}</div>
    </>
  ) : (
    content
  );
  const propias: SlotProps = {
    ...slot(STAT_SLOTS, "root", classNames, statClasses({ tone: family.tone, hasIcon, className })),
    // El `style` del consumidor va DESPUÉS: gana sobre el de la familia.
    "aria-busy": loading || undefined,
    style: family.style ? { ...family.style, ...style } : style,
    ...rest
  };
  // Con `render` el destino lo pone el elemento del consumidor: un `href` acá lo pisaría.
  if (render === undefined && href !== undefined) {
    return renderSlot(<a href={href} />, propias, { ref, children: body }, (props) => <a {...props} />);
  }
  return renderSlot(render, propias, { ref, children: body }, (props) => <div {...props} />);
}
