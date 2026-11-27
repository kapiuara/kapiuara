import type { HTMLAttributes, ReactNode, Ref } from "react";
import { KapiButton } from "../inputs/KapiButton";
import { selectedCountLabel } from "./bulkBarLogic";
import "./KapiBulkBar.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { BULK_BAR_SLOTS } from "./bulkBarSlots";

/** Partes de `KapiBulkBar` que acepta `classNames` (`root`, `label`, `actions`). */
export type KapiBulkBarClassNames = KapiClassNames<"bulkBar">;

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región; `role` y `aria-label` son propios. */
export type KapiBulkBarProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role" | "aria-label"> & {
  /** Ref al `<div>` raíz de la barra. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `label`, `actions`). Se suman a las propias. */
  classNames?: KapiBulkBarClassNames | undefined;
  /** Cantidad de filas seleccionadas. */
  count: number;
  /** Vacía la selección. */
  onClear: () => void;
  /** Botones de acción masiva. La barra es una superficie densa: su propio "Limpiar" es `size="sm"`, así que las acciones van en `sm` para quedar a la misma altura (32px). */
  children?: ReactNode;
  /** Texto del botón de limpiar. Gana sobre `labels.clear` ("Limpiar"). */
  clearLabel?: string | undefined;
  /** Default `selectedCountLabel` ("N seleccionadas"). */
  countLabel?: ((n: number) => string) | undefined;
  /** Borde donde se clava la barra: arriba (estilo Gmail) o abajo. Default `"bottom"`. */
  placement?: "top" | "bottom" | undefined;
  /** Textos fijos (nombre de la región y botón de limpiar). */
  labels?: KapiLabelsOverride<KapiBulkBarLabels> | undefined;
};

export type KapiBulkBarLabels = {
  region: string;
  clear: string;
  /** Conteo con una fila; `{n}` = cantidad. Lo pisa `countLabel`. */
  selectedOne: string;
  /** Conteo con 0 o varias filas; `{n}` = cantidad. Lo pisa `countLabel`. */
  selectedMany: string;
};

export const DEFAULT_BULK_BAR_LABELS: KapiBulkBarLabels = {
  region: "Acciones de selección",
  clear: "Limpiar",
  selectedOne: "{n} seleccionada",
  selectedMany: "{n} seleccionadas"
};

/**
 * Barra sticky de acciones masivas: a la izquierda el conteo, después las acciones
 * que pase el consumidor y un botón "Limpiar" (ghost). Renderizala sólo con selección.
 */
export const KapiBulkBar = ({
  count,
  onClear,
  children,
  clearLabel,
  countLabel,
  classNames,
  className,
  placement = "bottom",
  labels,
  ...rest
}: KapiBulkBarProps) => {
  const tx = useLabels("bulkBar", DEFAULT_BULK_BAR_LABELS, labels);
  return (
    <div
      {...rest}
      {...slot(BULK_BAR_SLOTS, "root", classNames, placement === "top" && "kapi-bulk-bar--top", className)}
      role="region"
      aria-label={tx.region}
    >
      <span {...slot(BULK_BAR_SLOTS, "label", classNames)} aria-live="polite">
        {countLabel ? countLabel(count) : selectedCountLabel(count, tx)}
      </span>
      <div {...slot(BULK_BAR_SLOTS, "actions", classNames)}>
        {children}
        <KapiButton size="sm" variant="ghost" onClick={onClear}>
          {clearLabel ?? tx.clear}
        </KapiButton>
      </div>
    </div>
  );
};
