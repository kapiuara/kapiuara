// Decisiones puras de KapiuaraInputGroup (clases y tamaño heredado por los segmentos).
import type { KapiuaraFieldStatus } from "./KapiuaraField";

export type KapiuaraInputGroupSize = "sm" | "md" | "lg";

/** Clases del grupo: el borde, el radio y el anillo de foco son suyos; los segmentos van sin borde. */
export const inputGroupClasses = ({
  size = "md",
  status,
  className = ""
}: {
  size?: KapiuaraInputGroupSize | undefined;
  status?: KapiuaraFieldStatus | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapiuara-inputgroup",
    size !== "md" && `kapiuara-inputgroup--${size}`,
    status && `kapiuara-inputgroup--${status}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Clases del segmento estático (texto o ícono: "https://", "$", una lupa). */
export const inputGroupAddonClasses = (className = ""): string =>
  ["kapiuara-inputgroup__addon", className].filter(Boolean).join(" ");

/** Tamaño de un control dentro de un grupo: el propio gana; si no, el del grupo; fuera de un grupo, nada. */
export const resolveGroupSize = <S extends string>(own: S | undefined, group: S | undefined): S | undefined =>
  own ?? group;

/**
 * Id del `KapiuaraSelect`. Dentro de un grupo envuelto en un `KapiuaraField` la etiqueta apunta al input
 * de texto, así que el select no reclama el id del field (evita ids duplicados) y usa el suyo.
 */
export const selectControlId = ({
  id,
  fieldControlId,
  autoId,
  inGroup
}: {
  id?: string | undefined;
  fieldControlId?: string | undefined;
  autoId: string;
  inGroup: boolean;
}): string => id ?? (inGroup ? undefined : fieldControlId) ?? autoId;
