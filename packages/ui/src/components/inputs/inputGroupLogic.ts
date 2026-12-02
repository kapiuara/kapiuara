// Decisiones puras de KapiInputGroup (clases y tamaño heredado por los segmentos).
import type { KapiFieldVisualStatus } from "./KapiField";
import { controlSizeName, type KapiControlSize } from "../scaleLogic";

/** Un paso de la escala compartida (`xs` … `xl`) o el alto en px, que heredan los segmentos. */
export type KapiInputGroupSize = KapiControlSize;

/** Clases del grupo: el borde, el radio y el anillo de foco son suyos; los segmentos van sin borde. */
export const inputGroupClasses = ({
  size = "md",
  status,
  className = ""
}: {
  size?: KapiInputGroupSize | undefined;
  status?: KapiFieldVisualStatus | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-inputgroup",
    `kapi-inputgroup--${controlSizeName(size)}`,
    status && `kapi-inputgroup--${status}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Clases del segmento estático (texto o ícono: "https://", "$", una lupa). */
export const inputGroupAddonClasses = (className = ""): string =>
  ["kapi-inputgroup__addon", className].filter(Boolean).join(" ");

/** Tamaño de un control dentro de un grupo: el propio gana; si no, el del grupo; fuera de un grupo, nada. */
export const resolveGroupSize = <S extends string | number>(
  own: S | undefined,
  group: S | undefined
): S | undefined => own ?? group;

/**
 * Id del `KapiSelect`. Dentro de un grupo envuelto en un `KapiField` la etiqueta apunta al input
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
