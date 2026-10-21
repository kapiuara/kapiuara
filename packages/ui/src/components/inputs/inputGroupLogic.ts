// Decisiones puras de CapyInputGroup (clases y tamaño heredado por los segmentos).
import type { CapyFieldStatus } from "./CapyField";

export type CapyInputGroupSize = "sm" | "md" | "lg";

/** Clases del grupo: el borde, el radio y el anillo de foco son suyos; los segmentos van sin borde. */
export const inputGroupClasses = ({
  size = "md",
  status,
  className = ""
}: {
  size?: CapyInputGroupSize | undefined;
  status?: CapyFieldStatus | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "capy-inputgroup",
    size !== "md" && `capy-inputgroup--${size}`,
    status && `capy-inputgroup--${status}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Clases del segmento estático (texto o ícono: "https://", "$", una lupa). */
export const inputGroupAddonClasses = (className = ""): string =>
  ["capy-inputgroup__addon", className].filter(Boolean).join(" ");

/** Tamaño de un control dentro de un grupo: el propio gana; si no, el del grupo; fuera de un grupo, nada. */
export const resolveGroupSize = <S extends string>(own: S | undefined, group: S | undefined): S | undefined =>
  own ?? group;

/**
 * Id del `CapySelect`. Dentro de un grupo envuelto en un `CapyField` la etiqueta apunta al input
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
