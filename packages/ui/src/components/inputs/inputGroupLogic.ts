// Decisiones puras de CapyInputGroup (clases y tamaño heredado por los segmentos).
import type { CapyFieldStatus } from "./CapyField";

export type CapyInputGroupSize = "sm" | "md" | "lg";

/** Clases del grupo: el borde, el radio y el anillo de foco son suyos; los segmentos van sin borde. */
export const inputGroupClasses = ({
  size = "md",
  status,
  className = ""
}: { size?: CapyInputGroupSize; status?: CapyFieldStatus; className?: string } = {}): string =>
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
