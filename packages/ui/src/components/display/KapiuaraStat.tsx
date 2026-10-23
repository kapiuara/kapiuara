import type { HTMLAttributes, ReactNode } from "react";
import { KapiuaraIconTile, type KapiuaraIconTileSize, type KapiuaraIconTileTone } from "./KapiuaraIconTile";
import { statClasses, statIconTone, type KapiuaraStatTone } from "./statLogic";
import "./display.css";

export type KapiuaraStatProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Rótulo en versalitas (ej. "Matriculados"). */
  label: ReactNode;
  /** Valor principal, en grande (número, monto…). */
  value: ReactNode;
  /** Línea secundaria bajo el valor (variación, período…). */
  note?: ReactNode;
  /** Color del valor/nota según el significado (success = bien, danger = alerta…). */
  tone?: KapiuaraStatTone;
  /** Ícono (lucide) en un `KapiuaraIconTile` a la izquierda del contenido. Decorativo. */
  icon?: ReactNode;
  /** Tono del tile. Por defecto sigue a `tone` (y `primary` si `tone` es neutral). */
  iconTone?: KapiuaraIconTileTone;
  /** Tile suave (fondo `*-bg`, ícono del tono) en vez de relleno sólido. */
  iconSoft?: boolean;
  /** Tamaño del tile (default `sm`). */
  iconSize?: KapiuaraIconTileSize;
};

/** Tarjeta de KPI de Suave. Agrupalas en un `.kapiuara-statgrid` para una fila responsive. */
export function KapiuaraStat({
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
}: KapiuaraStatProps) {
  const hasIcon = icon != null;
  const content = (
    <>
      <div className="kapiuara-ct">{label}</div>
      <div className="kapiuara-statcard__v">{value}</div>
      {note != null && <div className="kapiuara-muted kapiuara-statcard__n">{note}</div>}
    </>
  );
  return (
    <div className={statClasses({ tone, hasIcon, className })} {...rest}>
      {hasIcon ? (
        <>
          <KapiuaraIconTile icon={icon} tone={statIconTone(tone, iconTone)} soft={iconSoft} size={iconSize} />
          <div className="kapiuara-statcard__body">{content}</div>
        </>
      ) : (
        content
      )}
    </div>
  );
}
