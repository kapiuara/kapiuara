import type { HTMLAttributes, ReactNode } from "react";
import { CapyIconTile, type CapyIconTileSize, type CapyIconTileTone } from "./CapyIconTile";
import { statClasses, statIconTone, type CapyStatTone } from "./statLogic";
import "./display.css";

export type CapyStatProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Rótulo en versalitas (ej. "Matriculados"). */
  label: ReactNode;
  /** Valor principal, en grande (número, monto…). */
  value: ReactNode;
  /** Línea secundaria bajo el valor (variación, período…). */
  note?: ReactNode;
  /** Color del valor/nota según el significado (success = bien, danger = alerta…). */
  tone?: CapyStatTone;
  /** Ícono (lucide) en un `CapyIconTile` a la izquierda del contenido. Decorativo. */
  icon?: ReactNode;
  /** Tono del tile. Por defecto sigue a `tone` (y `primary` si `tone` es neutral). */
  iconTone?: CapyIconTileTone;
  /** Tile suave (fondo `*-bg`, ícono del tono) en vez de relleno sólido. */
  iconSoft?: boolean;
  /** Tamaño del tile (default `sm`). */
  iconSize?: CapyIconTileSize;
};

/** Tarjeta de KPI de Suave. Agrupalas en un `.capy-statgrid` para una fila responsive. */
export function CapyStat({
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
}: CapyStatProps) {
  const hasIcon = icon != null;
  const content = (
    <>
      <div className="capy-ct">{label}</div>
      <div className="capy-statcard__v">{value}</div>
      {note != null && <div className="capy-muted capy-statcard__n">{note}</div>}
    </>
  );
  return (
    <div className={statClasses({ tone, hasIcon, className })} {...rest}>
      {hasIcon ? (
        <>
          <CapyIconTile icon={icon} tone={statIconTone(tone, iconTone)} soft={iconSoft} size={iconSize} />
          <div className="capy-statcard__body">{content}</div>
        </>
      ) : (
        content
      )}
    </div>
  );
}
