import type { HTMLAttributes, ReactNode } from "react";
import { CapyButton } from "../inputs/CapyButton";
import { selectedCountLabel } from "./bulkBarLogic";
import "./CapyBulkBar.css";
import { useLabels } from "../locale/CapyLocaleProvider";
import type { CapyLabelsOverride } from "../labelsLogic";

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región; `role` y `aria-label` son propios. */
export type CapyBulkBarProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role" | "aria-label"> & {
  /** Cantidad de filas seleccionadas. */
  count: number;
  /** Vacía la selección. */
  onClear: () => void;
  /** Botones de acción masiva. */
  children?: ReactNode;
  /** Texto del botón de limpiar. Gana sobre `labels.clear` ("Limpiar"). */
  clearLabel?: string;
  /** Default `selectedCountLabel` ("N seleccionadas"). */
  countLabel?: (n: number) => string;
  /** Borde donde se clava la barra: arriba (estilo Gmail) o abajo. Default `"bottom"`. */
  placement?: "top" | "bottom";
  /** Textos fijos (nombre de la región y botón de limpiar). */
  labels?: CapyLabelsOverride<CapyBulkBarLabels> | undefined;
};

export type CapyBulkBarLabels = { region: string; clear: string };

export const DEFAULT_BULK_BAR_LABELS: CapyBulkBarLabels = {
  region: "Acciones de selección",
  clear: "Limpiar"
};

/**
 * Barra sticky de acciones masivas: a la izquierda el conteo, después las acciones
 * que pase el consumidor y un botón "Limpiar" (ghost). Renderizala sólo con selección.
 */
export const CapyBulkBar = ({
  count,
  onClear,
  children,
  clearLabel,
  countLabel = selectedCountLabel,
  className,
  placement = "bottom",
  labels,
  ...rest
}: CapyBulkBarProps) => {
  const tx = useLabels("bulkBar", DEFAULT_BULK_BAR_LABELS, labels);
  return (
    <div
      {...rest}
      className={`capy-bulk-bar${placement === "top" ? " capy-bulk-bar--top" : ""}${className ? ` ${className}` : ""}`}
      role="region"
      aria-label={tx.region}
    >
      <span className="capy-bulk-bar__label" aria-live="polite">
        {countLabel(count)}
      </span>
      <div className="capy-bulk-bar__actions">
        {children}
        <CapyButton size="sm" variant="ghost" onClick={onClear}>
          {clearLabel ?? tx.clear}
        </CapyButton>
      </div>
    </div>
  );
};
