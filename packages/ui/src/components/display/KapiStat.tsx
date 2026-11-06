import type { HTMLAttributes, ReactNode, Ref } from "react";
import { KapiIconTile, type KapiIconTileSize, type KapiIconTileTone } from "./KapiIconTile";
import { statClasses, statIconTone, type KapiStatTone } from "./statLogic";
import "./display.css";

export type KapiStatProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Rótulo en versalitas (ej. "Inscriptos"). */
  label: ReactNode;
  /** Valor principal, en grande (número, monto…). */
  value: ReactNode;
  /** Línea secundaria bajo el valor (variación, período…). */
  note?: ReactNode;
  /** Color del valor/nota según el significado (success = bien, danger = alerta…). */
  tone?: KapiStatTone | undefined;
  /** Ícono (lucide) en un `KapiIconTile` a la izquierda del contenido. Decorativo. */
  icon?: ReactNode;
  /** Tono del tile. Por defecto sigue a `tone` (y `primary` si `tone` es neutral). */
  iconTone?: KapiIconTileTone | undefined;
  /** Tile suave (fondo `*-bg`, ícono del tono) en vez de relleno sólido. */
  iconSoft?: boolean | undefined;
  /** Tamaño del tile (default `sm`). */
  iconSize?: KapiIconTileSize | undefined;
};

/** Tarjeta de KPI. Agrupalas en un `.kapi-statgrid` para una fila responsive. */
export function KapiStat({
  label,
  value,
  note,
  tone = "neutral",
  icon,
  iconTone,
  iconSoft = false,
  iconSize = "sm",
  className,
  ...rest
}: KapiStatProps) {
  const hasIcon = icon != null;
  const content = (
    <>
      <div className="kapi-ct">{label}</div>
      <div className="kapi-statcard__v">{value}</div>
      {note != null && <div className="kapi-muted kapi-statcard__n">{note}</div>}
    </>
  );
  return (
    <div className={statClasses({ tone, hasIcon, className })} {...rest}>
      {hasIcon ? (
        <>
          <KapiIconTile icon={icon} tone={statIconTone(tone, iconTone)} soft={iconSoft} size={iconSize} />
          <div className="kapi-statcard__body">{content}</div>
        </>
      ) : (
        content
      )}
    </div>
  );
}
